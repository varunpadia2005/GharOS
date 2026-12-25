const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 p.setDefaultTimeout(4000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
   window.SpeechRecognition=class{
     start(){setTimeout(()=>this.onresult({results:[[{transcript:'sabzi 450'}]]}),30)}
     abort(){}
   }
   Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:fn=>fn({coords:{latitude:28.6139,longitude:77.209}})}})
 })
 await p.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{current:{weather_code:63,temperature_2m:24}}}))
 await p.goto(require('url').pathToFileURL(require('path').resolve('GharOS.html')).href)
 const click=text=>p.getByText(text,{exact:true}).first().click()
 await click('Voice entry')
 await click('Speak now')
 await p.waitForSelector('.notice')
 assert.equal(await p.evaluate(()=>s.balance),2050)
 assert.equal(await p.evaluate(()=>s.log[0].name),'sabzi')
 assert(await p.evaluate(()=>parseFloat(document.querySelector('.liquid').style.height)<50))
 await click('Undo')
 assert.equal(await p.evaluate(()=>s.balance),2500)
 await click('Enable weather')
 await click('Use my location')
 await p.getByText(/Rain · 24/).waitFor()
 assert.equal(await p.locator('.weatherFX path').count(),64)
 await p.evaluate(()=>refreshSky(new Date(2026,11,25,6,30)))
 assert(await p.locator('.rooster').isVisible())
 assert(await p.locator('.sun').isVisible())
 for(const width of [320,360,390,430]){
   await p.setViewportSize({width,height:840})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('.primary').getBoundingClientRect().bottom<document.querySelector('#weatherChip').getBoundingClientRect().top))
 }
 await p.evaluate(()=>refreshSky(new Date(2026,11,25,22)))
 assert(await p.locator('.moon').isVisible())
 assert(!await p.locator('.flock').isVisible())
 await click('More')
 await p.locator('dialog').getByText('Fridge Rescue').click()
 await click('Estimate savings')
 await click('Confirm meal and savings')
 await click('Overview')
 assert.equal(await p.locator('.leaf').count(),1)
 await p.evaluate(()=>{markSavings(50);render()})
 assert.equal(await p.locator('.leaf').count(),1)
 assert.deepEqual(errors,[])
 console.log('Voice, undo, weather, sky, mobile and streak checks passed')
 }finally{await browser.close()}
})()
