const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {Readable}=require('node:stream')
const {get,put,head,BlobNotFoundError,BlobPreconditionFailedError}=require('@vercel/blob')
const openAccounts=require('../accounts')
const storagePath='households-v1.sqlite'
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
 if(!['account','parse','voice/config','voice/listen','voice/speak'].includes(op))return fail(404,'Unknown endpoint')
 if(req.headers.origin&&req.headers.origin!=='https://'+req.headers.host)return fail(403,'This request needs the original site.')
 if(limit(req.headers['x-real-ip']||req.headers['x-forwarded-for']||'unknown'))return fail(429,'Please slow down and try again shortly.')
 if(op!=='voice/config'&&req.method!=='POST')return fail(405,'Use POST.')
 if(op==='account'&&req.headers['x-gharos']!=='account')return fail(403,'Invalid account request.')
 if(!process.env.BLOB_READ_WRITE_TOKEN)return fail(503,'Private storage is not connected.')
 if(!req.headers.cookie?.includes('ghar_session=')&&op!=='account')return fail(401,'Sign in first.')
 const chunks=[]
 for await(const chunk of req)chunks.push(Buffer.from(chunk))
 let raw=Buffer.concat(chunks)
 if(!raw.length&&req.body)raw=Buffer.from(typeof req.body==='string'||Buffer.isBuffer(req.body)?req.body:JSON.stringify(req.body))
 const request=Object.assign(Readable.from([raw]),{headers:req.headers,method:req.method,url:'/'+op})
 if(op==='account'&&!req.headers.cookie?.includes('ghar_session=')&&JSON.parse(raw).action==='current')return res.end('null')
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ghar-'))
 const file=path.join(dir,'accounts.sqlite')
 let auth
 try{
  req.phase='read'
  const meta=await head(storagePath).catch(e=>{if(e instanceof BlobNotFoundError)return null;throw e})
  const blob=meta?await get(storagePath,{access:'private',useCache:false}):null
  if(meta&&!blob)throw Error('Storage temporarily unavailable')
  if(blob){
   req.phase='etag'
   if(!meta.etag)throw Error('Missing storage version')
   req.phase='download'
   fs.writeFileSync(file,Buffer.from(await new Response(blob.stream).arrayBuffer()),{mode:0o600})
  }
  req.phase='sqlite'
  auth=openAccounts(file,330) // Household calendar uses Indian Standard Time on Vercel.
  if(op!=='account'){
   if(!auth.current(request))return fail(401,'Please sign in again.')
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
   await put(storagePath,fs.readFileSync(file),{access:'private',addRandomSuffix:false,
    allowOverwrite:!!blob,...(blob?{ifMatch:meta.etag}:{})})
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
  console.error('Request failed',req.phase,err.constructor.name,err.code||'',String(err.message).replace(/[A-Za-z0-9_-]{18,}/g,'[redacted]').slice(0,130))
  if(!res.headersSent){res.statusCode=conflict?409:503;res.end(JSON.stringify({error:conflict?'Data changed. Refresh and retry.':'Service unavailable. Please retry.'}))}
 }
}
