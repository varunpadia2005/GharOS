const {DatabaseSync}=require('node:sqlite')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {database}=require('./postgres')

const schema=[
 'CREATE SCHEMA gharos',
 'CREATE TABLE gharos.homes(id SERIAL PRIMARY KEY, name TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL)',
 'CREATE TABLE gharos.people(id SERIAL PRIMARY KEY, handle TEXT UNIQUE NOT NULL, name TEXT, lang TEXT, avatar TEXT, home INTEGER REFERENCES gharos.homes, role TEXT, salt TEXT, pass BYTEA NOT NULL)',
 'CREATE INDEX people_home ON gharos.people(home)',
 'CREATE TABLE gharos.sessions(token TEXT PRIMARY KEY, person INTEGER REFERENCES gharos.people ON DELETE CASCADE, expires BIGINT)',
 'CREATE INDEX sessions_person ON gharos.sessions(person)',
 'CREATE INDEX sessions_expiry ON gharos.sessions(expires)',
 'CREATE TABLE gharos.invites(token TEXT PRIMARY KEY, home INTEGER REFERENCES gharos.homes, role TEXT, expires BIGINT)',
 'CREATE INDEX invites_home ON gharos.invites(home)'
]
const tables={homes:'id,name,version,data',people:'id,handle,name,lang,avatar,home,role,salt,pass',sessions:'token,person,expires',invites:'token,home,role,expires'}

async function migrate(client,source){
 const counts={}
 await client.query('BEGIN')
 try{
  // Creating a new schema deliberately refuses a repeat or a merge.
  for(const sql of schema)await client.query(sql)
  if(source){
   source.exec('BEGIN')
   if(source.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid SQLite source')
   for(const [table,columns] of Object.entries(tables)){
    const rows=source.prepare('SELECT '+columns+' FROM '+table).all()
    for(let i=0;i<rows.length;i+=100){
     const values=[]
     const tuples=rows.slice(i,i+100).map(row=>{
      if(table==='homes')JSON.parse(row.data)
      return '('+columns.split(',').map(k=>'$'+values.push(k==='pass'?Buffer.from(row[k]):row[k])).join(',')+')'
     })
     await client.query('INSERT INTO gharos.'+table+' ('+columns+') VALUES '+tuples.join(','),values)
    }
    const check=await client.query('SELECT count(*)::int AS n FROM gharos.'+table)
    if(check.rows[0].n!==rows.length)throw Error('Row count mismatch')
    counts[table]=rows.length
   }
   const last=source.prepare("SELECT seq FROM sqlite_sequence WHERE name='people'").get()?.seq||0
   for(const table of ['homes','people']){
    await client.query("SELECT setval('gharos."+table+"_id_seq', GREATEST(COALESCE(max(id),0),$1::int)+1, false) FROM gharos."+table,[table==='people'?last:0])
   }
   source.exec('COMMIT')
  }
  await client.query('COMMIT')
  return counts
 }catch(err){
  if(source?.isTransaction)source.exec('ROLLBACK')
  await client.query('ROLLBACK')
  throw err
 }
}
module.exports=migrate
async function main(){
 const mode=process.argv[2]
 if(!['--blob','--sqlite','--empty'].includes(mode))throw Error('Select a source')
 let dir,source,client,pool
 try{
  let file=process.argv[3]
  if(mode==='--blob'){
   const blob=await require('@vercel/blob').get('households-v1.sqlite',{access:'private',useCache:false})
   if(!blob?.stream)throw Error('Missing snapshot')
   dir=fs.mkdtempSync(path.join(os.tmpdir(),'gharos-import-'))
   file=path.join(dir,'source.sqlite')
   fs.writeFileSync(file,Buffer.from(await new Response(blob.stream).arrayBuffer()),{mode:0o600})
  }
  if(mode!=='--empty')source=new DatabaseSync(file,{readOnly:true})
  pool=database()
  client=await pool.connect()
  console.log('Committed migration',await migrate(client,source))
 }finally{
  source?.close()
  if(dir)fs.rmSync(dir,{recursive:true,force:true})
  client?.release()
  await pool?.end()
 }
}
if(require.main===module)main().catch(err=>{
 console.error('Migration failed. Check the source, connection and destination schema.',err.code||'')
 process.exitCode=1
})
