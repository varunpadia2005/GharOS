const {chromium}=require('playwright'),assert=require('node:assert/strict')
const server=require('./server')
const original=global.fetch
let calls=[],transcript='आज का बजट कितना है?'
const wav=Buffer.alloc(16044)
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
wav.write('data',36);wav.writeUInt32LE(16000,40)
global.fetch=async(url,{headers,body})=>{
 assert.equal(headers['api-subscription-key'],'test-only')
 if(url==='https://api.sarvam.ai/speech-to-text'){
  assert(body.get('file').size>0)
  assert.equal(body.get('language_code'),'hi-IN')
  assert.equal(body.get('model'),'saaras:v4')
  calls.push('stt')
  return Response.json({transcript})
 }
 assert.equal(url,'https://api.sarvam.ai/text-to-speech')
 const data=JSON.parse(body)
 assert.equal(data.model,'bulbul:v3')
 assert.equal(data.language_code,'hi-IN')
 calls.push(data.text)
 return Response.json({audios:[wav.toString('base64')]})
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--no-proxy-server']})
 try{
 process.env.SARVAM_API_KEY='test-only'
 const p=await b.newPage({reducedMotion:'reduce'})
 p.setDefaultTimeout(6000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.evaluate(async()=>{await enterAccount(await api('create',{handle:'voice',name:'Voice',password:'test-password-only',home:'Demo',lang:'en',sample:true}))})
 await p.locator('.provider').getByText('Sarvam AI').waitFor()
 await p.selectOption('header select','hi')
 await p.click('.orbButton')
 async function speak(){
 await p.getByText('Speak now',{exact:true}).click()
 await p.getByText('Stop & send',{exact:true}).waitFor()
 await p.waitForTimeout(600)
 await p.getByText('Stop & send',{exact:true}).click()
 }
 await speak()
 await p.locator('dialog .voicePanel').getByText('Bulbul v3').waitFor()
 assert.match(calls[1],/116/)
 assert.equal(await p.evaluate(()=>s.log.length),0)
 await p.waitForFunction(()=>replyAudio?.currentTime>0)
 transcript='सब्जी 450 रुपये।'
 await speak()
 await p.locator('main .voicePanel').getByText('Bulbul v3').waitFor()
 assert.equal(await p.evaluate(()=>s.balance),2050)
 assert.match(calls[3],/2050/)
 await p.waitForFunction(()=>!playing)
 transcript='क्या मैं ५०० रुपये खर्च कर सकता हूँ?'
 await p.click('.orbButton')
 await speak()
 await p.locator('#projection').waitFor()
 await p.locator('dialog .voicePanel b').waitFor()
 assert.match(calls[5],/500.*37/)
 assert.equal(await p.evaluate(()=>s.balance),2050)
 assert.deepEqual(errors,[])
 console.log('Mock Sarvam Hindi STT, budget question, WAV playback and expense reply passed')
 }finally{global.fetch=original;await b.close();server.close()}
})()
