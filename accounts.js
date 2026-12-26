const operations=['correct','plan','buy','unplan']
const applyOperation=require('./household')
const {DatabaseSync}=require('node:sqlite')
const {randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const attempts=new Map()
function openAccounts(file,calendarOffset=null){
const db=new DatabaseSync(file)
db.exec(`
CREATE TABLE IF NOT EXISTS homes(id INTEGER PRIMARY KEY, name TEXT, version INTEGER DEFAULT 1, data TEXT);
CREATE TABLE IF NOT EXISTS people(id INTEGER PRIMARY KEY AUTOINCREMENT, handle TEXT UNIQUE, name TEXT, lang TEXT, avatar TEXT, home INTEGER REFERENCES homes, role TEXT, salt TEXT, pass BLOB);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, person INTEGER REFERENCES people ON DELETE CASCADE, expires INTEGER);
CREATE TABLE IF NOT EXISTS invites(token TEXT PRIMARY KEY, home INTEGER REFERENCES homes, role TEXT, expires INTEGER);
`)
const one=(sql,...args)=>db.prepare(sql).get(...args)
const run=(sql,...args)=>db.prepare(sql).run(...args)
const token=()=>randomBytes(24).toString('base64url')
const hash=x=>createHash('sha256').update(x).digest('hex')
const key=(pass,salt)=>derive(pass,salt,64,{N:32768,r:8,p:3,maxmem:67108864})
const check=(condition,status=400,message='Check your details and try again.')=>{if(!condition)throw Object.assign(Error(message),{status})}
const str=(x,max=48)=>typeof x==='string'&&x.trim()&&x.length<=max
const money=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9
const day=()=>Math.floor((Date.now()+(calendarOffset??-new Date().getTimezoneOffset())*60000)/86400000)
const cookie=req=>hash(req.headers.cookie?.match(/(?:^|; *)ghar_session=([\w-]+)/)?.[1]||'')
function current(req){
 return one('SELECT p.* FROM sessions s JOIN people p ON s.person=p.id WHERE token=? AND expires>?',cookie(req),Date.now())
}
function session(req,res,id){
 const value=token()
 run('DELETE FROM sessions WHERE token=? OR expires<=?',cookie(req),Date.now())
 if(id)run('INSERT INTO sessions VALUES(?,?,?)',hash(value),id,Date.now()+43200000)
 res.setHeader('Set-Cookie','ghar_session='+(id?value:'')+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(id?43200:0))
}
function snapshot(person){
 const home=one('SELECT * FROM homes WHERE id=?',person.home)
 const people=db.prepare('SELECT id,name,role,lang,avatar FROM people WHERE home=? ORDER BY id').all(person.home)
 return {calendarOffset,id:person.id,handle:person.handle,home:home.name,version:home.version,people,state:JSON.parse(home.data)}
}
function newHome(sample){
 const base={balance:0,end:day()+30,bills:0,travel:0,reserve:0,minimum:0,stock:[],log:[],rescued:0,saved:0}
 if(sample)Object.assign(base,{balance:2500,end:day()+12,bills:300,travel:500,reserve:300,minimum:100,stock:[{name:'Paneer',q:'200 g',end:day()+1},{name:'Bread',q:'6 slices',end:day()+2},{name:'Tomatoes',q:'500 g',end:day()+2}]})
 return JSON.stringify(base)
}
function update(person,b){
 const home=one('SELECT * FROM homes WHERE id=?',person.home)
 check(person.role!=='Viewer',403,'Viewers cannot change household data.')
 check(home.version===b.version,409,'The household changed. Latest data loaded. Please retry.')
 const data=JSON.parse(home.data)
 if(operations.includes(b.action))applyOperation(data,person,b,token())
 else if(b.action==='budget'){
  check(person.role==='Owner',403,'Only the owner can set the budget.')
  for(const k of ['balance','bills','travel','reserve','minimum']){check(money(b[k]));data[k]=b[k]}
  check(Number.isInteger(b.end)&&b.end>day()&&b.end<=day()+365)
  data.end=b.end
 }else if(b.action==='undo'){
  const last=data.log[0]
  check(last?.id===b.item&&last.byId===person.id&&last.quick&&Date.now()-last.at<30000,409,'Only your latest voice entry can be undone.')
  data.balance+=data.log.shift().cost
 }else{
  check(str(b.name,1500)&&money(b.cost)&&Array.isArray(b.stock)&&b.stock.length<=2000)
  data.stock=b.stock.map(({name,q,end})=>{
   check(str(name,160)&&str(q,120)&&(end==null||Number.isInteger(end)&&end>=0&&end<=100000))
   return {name,q,end:end??null}
  })
  if(b.meal){
   check(money(b.saving))
   data.saved+=b.saving
   data.rescued++
   if(b.saving&&data.lastSaved!==day()){
    data.streak=data.lastSaved===day()-1?data.streak+1:1
    data.lastSaved=day()
   }
  }
  data.balance-=b.cost
  const category=str(b.category,40)?b.category:'Other'
  data.log.unshift({id:token(),category,kind:b.meal?'meal':b.kind==='inventory'?'inventory':'expense',meal:!!b.meal,saving:b.meal?b.saving:0,byId:person.id,by:person.name,name:b.name,cost:b.cost,date:new Date().toLocaleDateString('en-IN',calendarOffset===330?{timeZone:'Asia/Kolkata'}:{}),at:Date.now(),quick:b.quick===true&&!b.meal})
 }
 run('UPDATE homes SET data=?,version=version+1 WHERE id=?',JSON.stringify(data),person.home)
}
async function account(req,res){
 res.setHeader('Content-Type','application/json')
 res.setHeader('Cache-Control','no-store')
 const send=data=>res.end(JSON.stringify(data))
 try{
  check(req.method==='POST'&&req.headers['x-gharos']==='account'&&req.headers['content-type']==='application/json',403)
  let raw=''
  req.setEncoding('utf8')
  for await(const chunk of req){raw+=chunk;check(raw.length<900000,413)}
  const b=JSON.parse(raw),a=b.action
  const me=current(req)
  if(a==='current')return send(me?snapshot(me):null)
  if(a==='logout'){session(req,res,null);return send(null)}
  if(['login','create','join','password'].includes(a)){
   const handle=String(b.handle||me?.handle||'').trim().toLowerCase()
   check(/^[a-z0-9._-]{3,32}$/.test(handle),400,'Use 3–32 letters, digits, dots, underscores or hyphens for your username.')
   check(str(b.password,256)&&b.password.length>=12,400,'Use at least 12 characters for your password.')
   const now=Date.now()
   for(const [k,v] of attempts)if(v.end<now)attempts.delete(k)
   const rate=attempts.get(handle)||{count:0,end:now+600000}
   attempts.set(handle,rate)
   check(++rate.count<=10,429,'Too many attempts. Try again in 10 minutes.')
   const found=one('SELECT * FROM people WHERE handle=?',handle)
   if(a==='login'||a==='password'){
    const proof=await key(a==='login'?b.password:String(b.old||''),found?.salt||token())
    check(found&&timingSafeEqual(found.pass,proof)&&one('SELECT id FROM people WHERE id=? AND salt=?',found.id,found.salt),401,'Incorrect username or password.')
    if(a==='password'){
     check(me?.id===found.id,403)
     const salt=token(),pass=await key(b.password,salt)
     check(current(req)?.id===me.id,401)
     run('UPDATE people SET salt=?,pass=? WHERE id=?',salt,pass,me.id)
     run('DELETE FROM sessions WHERE person=?',me.id)
    }
    attempts.delete(handle)
    session(req,res,found.id)
    return send(snapshot(found))
   }
   check(str(b.name)&&['en','hi','bn'].includes(b.lang))
   const salt=token(),pass=await key(b.password,salt)
   check(!one('SELECT id FROM people WHERE handle=?',handle),409,'That username is already taken.')
   let home,role='Owner'
   db.exec('BEGIN IMMEDIATE')
   let id
   try{
    if(a==='join'){
     const invite=one('SELECT * FROM invites WHERE token=? AND expires>?',hash(String(b.code).trim()),Date.now())
     check(invite,400,'This invite is invalid, expired or already used.')
     home=invite.home;role=invite.role
     run('DELETE FROM invites WHERE token=?',invite.token)
     run('UPDATE homes SET version=version+1 WHERE id=?',home)
    }else{
     check(str(b.home))
     home=run('INSERT INTO homes(name,data) VALUES(?,?)',b.home.trim(),newHome(b.sample===true)).lastInsertRowid
    }
    id=run('INSERT INTO people(handle,name,lang,avatar,home,role,salt,pass) VALUES(?,?,?,?,?,?,?,?)',handle,b.name.trim(),b.lang,'🌿',home,role,salt,pass).lastInsertRowid
    db.exec('COMMIT')
   }catch(e){db.exec('ROLLBACK');throw e}
   session(req,res,id)
   return send(snapshot({id,handle,home}))
  }
  check(me&&b.id===me.id,401,'Please sign in again.')
  if(['budget','entry','undo',...operations].includes(a))update(me,b)
  else if(a==='profile'){
   check(str(b.name)&&['en','hi','bn'].includes(b.lang)&&['🌿','🌻','🪷','🐯','🦚','🌙','☀️','🦋'].includes(b.avatar))
   run('UPDATE people SET name=?,lang=?,avatar=? WHERE id=?',b.name.trim(),b.lang,b.avatar,me.id)
   run('UPDATE homes SET version=version+1 WHERE id=?',me.home)
  }else{
   check(me.role==='Owner',403,'Owner access required.')
   if(a==='invite'){
    check(['Member','Viewer'].includes(b.role))
    const code=token()
    run('INSERT INTO invites VALUES(?,?,?,?)',hash(code),me.home,b.role,Date.now()+86400000)
    return send({code})
   }else if(a==='revoke')run('DELETE FROM invites WHERE home=?',me.home)
   else{
    check(one("SELECT id FROM people WHERE home=? AND id=? AND role!='Owner'",me.home,b.target),403)
    if(a==='remove')run('DELETE FROM people WHERE id=?',b.target)
    else{
     check(a==='role'&&['Member','Viewer'].includes(b.role))
     run('UPDATE people SET role=? WHERE id=?',b.role,b.target)
    }
    run('UPDATE homes SET version=version+1 WHERE id=?',me.home)
   }
  }
  send(snapshot(me))
 }catch(e){res.statusCode=e.status||400;send({error:e.status?e.message:'Unable to complete request. Check your details.'})}
}
return {account,current,close:()=>db.close(),changes:()=>one('SELECT total_changes() AS count').count}
}
module.exports=openAccounts
