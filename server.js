const http=require('node:http'),fs=require('node:fs')
const persistent=require.main===module
if(persistent)fs.mkdirSync('.gharos',{recursive:true})
const postgres=persistent&&!!(process.env.DATABASE_URL||process.env.POSTGRES_URL)
const auth=postgres?null:require('./accounts')(persistent?'.gharos/accounts.sqlite':':memory:')
const compactIcons=require('./build').iconBundle()
const files={'/':'index.html','/GharOS.html':'GharOS.html','/home.svg':'home.svg',...require('./build')}
module.exports=http.createServer(async (req,res)=>{
try{

const path=new URL(req.url,'http://localhost').pathname
req.url=['/index.html','/inventory','/expenses','/plan','/rescue','/family','/shopping'].includes(path)?'/':path
res.setHeader('Cache-Control','no-store')
const host=req.headers.host
if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host)||req.headers.origin&&req.headers.origin!=='http://'+host){res.writeHead(403);return res.end()}
res.setHeader('X-Frame-Options','SAMEORIGIN')
if(postgres&&['/account','/voice/config','/voice/listen','/voice/speak','/voice/intent','/voice/translate','/parse'].includes(req.url))return await require('./postgres').serve(req,res,req.url.slice(1))
if(req.url==='/account')return await auth.account(req,res)
if((req.url==='/parse'||req.url.startsWith('/voice/'))&&!await auth.current(req)){
 res.writeHead(401,{'Content-Type':'application/json'});return res.end(JSON.stringify({enabled:false,error:'Sign in for connected features.'}))
}
if(['/voice/config','/voice/listen','/voice/speak','/voice/intent','/voice/translate'].includes(req.url))return await require('./sarvam')(req,res)
if(req.url==='/sw.js'){
 res.setHeader('Content-Type','text/javascript')
 return res.end(require('./worker-build')(Object.keys(require('./build'))))
}
if(['/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png','/maskable.png'].includes(req.url)){
 res.setHeader('Content-Type',req.url.endsWith('.png')?'image/png':'application/manifest+json')
 return res.end(fs.readFileSync('pwa'+req.url))
}
if(Object.hasOwn(files,req.url)){
res.setHeader('Content-Type',(req.url==='/'||req.url==='/GharOS.html')?'text/html; charset=utf-8':req.url.endsWith('svg')?'image/svg+xml':'text/javascript; charset=utf-8')
if(req.url==='/')return res.end(fs.readFileSync('index.html','utf8').replace('<!--sky-->',fs.readFileSync('sky.css','utf8')))
if(req.url==='/icons.js')return res.end(compactIcons)
if(req.url==='/house.js')return res.end('const houseSVG='+JSON.stringify(fs.readFileSync('home.svg','utf8')))
return res.end(fs.readFileSync(files[req.url]))
}
if(req.url!='/parse'||req.method!='POST'||req.headers['content-type']!='application/json'){res.writeHead(404);return res.end()}
return await require('./parse')(req,res)
}catch{res.statusCode=503;res.end(JSON.stringify({error:'Could not read this entry. Check your connection and API configuration or enter it manually.'}))}
})
const server=module.exports
if(require.main===module){
 let port=Number(process.env.GHAROS_PORT||3150)
 const lastPort=port+9
 server.on('error',error=>{
  if(error.code==='EADDRINUSE'&&port<lastPort){
   server.listen(++port,'127.0.0.1')
   return
  }
  throw error
 })
 server.once('listening',()=>{
  const address='http://127.0.0.1:'+server.address().port+'/'
  console.log('Open '+address+'  |  '+(process.env.SARVAM_API_KEY?'Sarvam key loaded':'Browser voice only'))
  if(process.argv.includes('--open')&&process.platform==='win32'){
   require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',address],{windowsHide:true},err=>{
    if(err)console.error('Open the address above in your browser.')
   })
  }
 })
 server.listen(port,'127.0.0.1')
}else server.listen(0,'127.0.0.1')
