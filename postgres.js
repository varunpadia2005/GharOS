const {Pool}=require('pg')
const openAccounts=require('./accounts')
let pool
function database(){
 if(!pool){
  const connectionString=process.env.DATABASE_URL||process.env.POSTGRES_URL
  if(!connectionString)throw Error('PostgreSQL connection missing')
  pool=new Pool({connectionString,max:4,connectionTimeoutMillis:10000,idleTimeoutMillis:15000,allowExitOnIdle:true})
  pool.on('error',()=>console.error('Idle database connection closed'))
 }
 return pool
}

async function serve(req,res,op,source=database()){
 const client=await source.connect()
 let cookie,result,status=200,broken=false
 try{
  await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE; SET LOCAL search_path TO gharos')
  const auth=openAccounts(client,330)
  if(op==='account'){
   const capture={statusCode:200,setHeader(k,v){if(k==='Set-Cookie')cookie=v},end(body){result=body}}
   await auth.account(req,capture)
   status=capture.statusCode
  }else if(!await auth.current(req)){
   status=401
   result=JSON.stringify({error:'Please sign in again.'})
  }
  await client.query(status===200?'COMMIT':'ROLLBACK')
 }catch(err){
  try{await client.query('ROLLBACK')}catch{broken=true}
  if(!['40001','40P01','23505'].includes(err.code))throw err
  status=409
  result=JSON.stringify({error:err.code==='23505'?'That username is already taken.':'Data changed. Refresh and retry.'})
 }finally{client.release(broken)}
 if(status===200&&op!=='account')return op==='parse'?require('./parse')(req,res):require('./sarvam')(req,res)
 res.setHeader('Content-Type','application/json')
 if(cookie&&status===200)res.setHeader('Set-Cookie',cookie+(process.env.VERCEL?'; Secure':''))
 res.statusCode=status
 res.end(result)
}
module.exports={serve,database}
