const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const server=require('./server')
;(async()=>{
 const fs=require('node:fs')
 fs.mkdirSync('.gharos',{recursive:true})
 const profile=fs.mkdtempSync('.gharos/test-profile-')
 const context=await chromium.launchPersistentContext(profile,{channel:'chrome',args:['--no-proxy-server'],viewport:{width:375,height:812},isMobile:true,hasTouch:true})
 try{
  const base='http://127.0.0.1:'+server.address().port

  const page=await context.newPage()
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base)
  await page.getByText('Install GharOS',{exact:true}).waitFor()

  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
  const cdp=await context.newCDPSession(page)
  const manifest=await cdp.send('Page.getAppManifest')
  assert.deepEqual(manifest.errors,[])
  assert.equal(JSON.parse(manifest.data).display,'standalone')
  assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors,[])
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const paths=await page.evaluate(async()=>Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname))))
  assert.ok(paths.flat().every(p=>['/',...Object.keys(require('./build'))].includes(p)||p.endsWith('.png')||p==='/manifest.webmanifest'))
  await context.setOffline(true)
  await page.goto(base+'/shopping')
  await page.getByText('Explore local demo').click()
  await page.locator('#nav .more').click()
  await page.locator('dialog .installApp').waitFor()
  assert.deepEqual(errors,[])
  console.log('Phone layout, Chrome installability, public cache and offline demo passed')
 }finally{await context.close();server.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:3})}
})()
