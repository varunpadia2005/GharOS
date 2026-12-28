const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {Readable}=require('node:stream')
const {get,put,head,BlobNotFoundError,BlobPreconditionFailedError}=require('@vercel/blob')
const openAccounts=require('../accounts')
const storagePath='households-v1.sqlite'
// Keep one bounded, read-only snapshot per warm instance. Always validate
// against private storage first, including for sign-outs and revoked sessions.
let cached=null
const limits=new Map()
function limit(ip){
 const now=Date.now()
 for(const [key,v] of limits)if(v.until<now)limits.delete(key)
 const bucket=limits.get(ip)||{until:now+60000,count:0}
 limits.set(ip,bucket)
 return ++bucket.count>90
}
async function handle(req,res){
 const op=new URL(req.url,'https://localhost').searchParams.get('op')
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Content-Type','application/json')
 const fail=(code,error)=>{res.statusCode=code;res.end(JSON.stringify({error}))}
 if(!['account','parse','voice/config','voice/listen','voice/speak','voice/intent','voice/translate'].includes(op))return fail(404,'Unknown endpoint')
 if(req.headers.origin&&req.headers.origin!=='https://'+req.headers.host)return fail(403,'This request needs the original site.')
 if(limit(req.headers['x-real-ip']||req.headers['x-forwarded-for']||'unknown'))return fail(429,'Please slow down and try again shortly.')
 if(op!=='voice/config'&&req.method!=='POST')return fail(405,'Use POST.')
 if(op==='account'&&req.headers['x-gharos']!=='account')return fail(403,'Invalid account request.')
 if(process.env.GHAROS_MAINTENANCE==='1')return fail(503,'Upgrading household storage. Please try again shortly.')
 if(!req.headers.cookie?.includes('ghar_session=')&&op!=='account')return fail(401,'Sign in first.')
 const chunks=[]
 for await(const chunk of req)chunks.push(Buffer.from(chunk))
 let raw=Buffer.concat(chunks)
 if(!raw.length&&req.body)raw=Buffer.from(typeof req.body==='string'||Buffer.isBuffer(req.body)?req.body:JSON.stringify(req.body))
 const request=Object.assign(Readable.from([raw]),{headers:req.headers,method:req.method,url:'/'+op})
 if(op==='account'&&!req.headers.cookie?.includes('ghar_session=')&&JSON.parse(raw).action==='current')return res.end('null')
 if(process.env.DATABASE_URL||process.env.POSTGRES_URL)return require('../postgres').serve(request,res,op)
 if(process.env.GHAROS_STORAGE==='postgres'||!process.env.BLOB_READ_WRITE_TOKEN)return fail(503,'Private storage is not connected.')
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ghar-'))
 const file=path.join(dir,'accounts.sqlite')
 let auth
 try{
  req.phase='read'
  const meta=await head(storagePath).catch(e=>{if(e instanceof BlobNotFoundError)return null;throw e})
  if(meta){
   if(!meta.etag)throw Error('Missing storage version')
   let bytes=cached?.version===meta.etag?cached.bytes:null
   if(!bytes){
    req.phase='download'
    const blob=await get(storagePath,{access:'private',useCache:false})
    if(!blob)throw Error('Storage temporarily unavailable')
    bytes=Buffer.from(await new Response(blob.stream).arrayBuffer())
    const version=blob.blob.etag?.replace(/^"|"$/g,'')
    if(version===meta.etag.replace(/^"|"$/g,'')&&bytes.length<=4194304)cached={version:meta.etag,bytes}
   }
   fs.writeFileSync(file,bytes,{mode:0o600})
  }
  req.phase='sqlite'
  auth=openAccounts(file,330) // Household calendar uses Indian Standard Time on Vercel.
  if(op!=='account'){
   if(!await auth.current(request))return fail(401,'Please sign in again.')
   if(op==='parse')return await require('../parse')(request,res)
   return await require('../sarvam')(request,res)
  }
  // Keep cookie and response private until the conditional storage write succeeds.
  let result,cookie
  const capture={statusCode:200,setHeader(k,v){if(k==='Set-Cookie')cookie=v},end(body){result=body}}
  await auth.account(request,capture)
  const changed=auth.changes()>0
  auth.close()
  auth=null
  if(changed&&capture.statusCode===200){
   req.phase='write'
   const bytes=fs.readFileSync(file)
   const written=await put(storagePath,bytes,{access:'private',addRandomSuffix:false,
    allowOverwrite:!!meta,...(meta?{ifMatch:meta.etag}:{})})
   cached=bytes.length<=4194304?{version:written.etag,bytes}:null
  }
  if(cookie&&capture.statusCode===200)res.setHeader('Set-Cookie',cookie+'; Secure')
  res.statusCode=capture.statusCode
  res.end(result)
 }finally{
  auth?.close()
  if(fs.existsSync(file))fs.unlinkSync(file)
  fs.rmdirSync(dir)
 }
}
module.exports=async(req,res)=>{
 try{await handle(req,res)}catch(err){
  const conflict=err instanceof BlobPreconditionFailedError||err.name==='BlobAlreadyExistsError'
  console.error('Request failed',req.phase,err.constructor.name,err.code||'')
  if(!res.headersSent){res.statusCode=conflict?409:503;res.end(JSON.stringify({error:conflict?'Data changed. Refresh and retry.':'Service unavailable. Please retry.'}))}
 }
}
