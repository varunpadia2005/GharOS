const assert=require('node:assert/strict')
const {PGlite}=require('@electric-sql/pglite')
const {Readable}=require('node:stream')
const {DatabaseSync}=require('node:sqlite')
const migrate=require('./migrate')
const {serve}=require('./postgres')
const fs=require('node:fs')
const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'ghar-test-'))
const file=dir+'/sample.sqlite'
const pg=new PGlite()
const client={query:(sql,args)=>sql.includes(';')?pg.exec(sql):pg.query(sql,args),release(){}}
const pool={connect:async()=>client}
let cookie=''
async function request(action,body={},auth){
 const req=Object.assign(Readable.from([Buffer.from(JSON.stringify({action,...body}))]),{method:'POST',headers:{cookie,'x-gharos':'account','content-type':'application/json'}})
 let data
 const res={statusCode:200,setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},end(raw){data=JSON.parse(raw)}}
 if(auth)await auth.account(req,res)
 else await serve(req,res,'account',pool)
 return {...data,status:res.statusCode}
}
;(async()=>{
 const credentials={handle:'migrationtest',password:'a sample password',lang:'hi',name:'Parent'}
 const auth=require('./accounts')(file,330)
 const a=await request('create',{...credentials,home:'Home',sample:true},auth)
 const {code}=await request('invite',{id:a.id,role:'Viewer'},auth)
 auth.close()
 const sqlite=new DatabaseSync(file,{readOnly:true})
 try{
  assert.deepEqual(await migrate(client,sqlite),{homes:1,people:1,sessions:1,invites:1})
  await assert.rejects(migrate(client,sqlite),{code:'42P06'})
 }finally{sqlite.close()}
 assert.deepEqual((await request('current')).state,a.state)
 const b=await request('join',{...credentials,handle:'viewer01',code})
 assert.equal(b.people[1].role,'Viewer')
 assert.equal((await request('budget',{id:b.id,version:b.version})).status,403)
 assert.equal((await request('join',{...credentials,handle:'other01',code})).status,400)
 const login=await request('login',credentials)
 assert.equal(login.id,a.id)
 const entry={id:a.id,version:login.version,name:'Sabzi',cost:450,stock:login.state.stock}
 assert.equal((await request('entry',entry)).state.balance,2050)
 assert.equal((await request('entry',entry)).status,409)
 assert.equal((await request('current')).state.balance,2050)
 const c=await request('create',{...credentials,handle:'another',home:'Separate'})
 assert.equal(c.people.length,1)
 assert.equal(c.state.balance,0)
 console.log('PostgreSQL migration, sessions, permissions, invites and budget tests passed')
})().finally(async()=>{await pg.close();fs.rmSync(dir,{recursive:true,force:true})})
