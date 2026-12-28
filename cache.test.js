delete process.env.DATABASE_URL
delete process.env.POSTGRES_URL
delete process.env.GHAROS_STORAGE
delete process.env.GHAROS_MAINTENANCE
const assert=require('node:assert/strict')
const {Readable}=require('node:stream')
const blobPath=require.resolve('@vercel/blob')
let storage,reads=0,version=0
const mock={
 head:async()=>{if(!version)throw new mock.BlobNotFoundError();return {etag:String(version)}},
 get:async()=>{reads++;return {blob:{etag:String(version)},stream:new Response(storage).body}},
 put:async(_,data,options)=>{
  assert.equal(options.access,'private')
  if(version&&options.ifMatch!==String(version))throw new mock.BlobPreconditionFailedError()
  storage=data
  return {etag:String(++version)}
 },
 BlobNotFoundError:class extends Error{},
 BlobPreconditionFailedError:class extends Error{}
}
require.cache[blobPath]={exports:mock}
process.env.BLOB_READ_WRITE_TOKEN='mock'
const handler=require('./api/gateway')
let cookie=''
async function request(action,payload={},server=handler){
 const req=Readable.from([Buffer.from(JSON.stringify({action,...payload}))])
 Object.assign(req,{url:'/api/gateway?op=account',method:'POST',headers:{cookie,'content-type':'application/json','x-gharos':'account'}})
 let data
 const res={setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},end(x){data=JSON.parse(x)}}
 await server(req,res)
 return data
}
;(async()=>{
 const a=await request('create',{handle:'cachetest',name:'Demo',home:'Test',lang:'hi',password:'example only passphrase',sample:true})
 assert.equal(a.state.balance,2500)
 assert.equal((await request('current')).id,a.id)
 assert.equal(reads,0)
 version++
 assert.equal((await request('current',{id:a.id,version:a.version})).unchanged,true)
 assert.equal(reads,1)
 assert.equal((await request('current')).id,a.id)
 assert.equal(reads,1)
 // Simulate a second instance revoking the session.
 const oldCookie=cookie
 const modulePath=require.resolve('./api/gateway')
 delete require.cache[modulePath]
 const other=require('./api/gateway')
 await request('logout',{},other)
 cookie=oldCookie
 assert.equal(await request('current'),null)
 assert.equal(reads,3)
 console.log('Private snapshot reuse and cross-instance sign-out passed')
})()
