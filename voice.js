let sarvamEnabled=false, recorder, replyAudio, replyId=0
const provider=()=>sarvamEnabled?'Sarvam AI':'Browser voice'
const phrase=(en,hi,bn)=>({en,hi,bn})[lang]
function voiceInfo(){
  return sarvamEnabled?
    '<div class="foot">Sarvam AI · Saaras · Ghar AI · Bulbul · '+lang+'-IN</div><p>Audio, typed requests and translated reports are sent to Sarvam. Tap Speak now, then Stop & send. Try “आज का बजट कितना है?”</p>':
    '<div class="foot">Browser voice · For Sarvam, run Start-GharOS.cmd with your API key and open the local dashboard.</div>'
}
function stopReply(){
  replyId++
  replyAudio?.pause()
  replyAudio=null
  playing=false
  syncVoice()
}
function voicePanel(){
  let panel=document.querySelector('.voicePanel')
  if(!panel){
    panel=document.createElement('div')
    panel.className='voicePanel'
    panel.setAttribute('role','status')
  }
  const parent=modal.open?modal:root
  if(panel.parentNode!==parent)parent.insertBefore(panel,parent.firstElementChild.nextSibling)
  return panel
}
async function sarvamRequest(path,body){
  const response=await fetch('/voice/'+path,{method:'POST',headers:{'X-GharOS':'voice','X-Language':lang+'-IN'},body})
  const data=await response.json()
  if(!response.ok)throw Error(data.error||'Sarvam request failed')
  return data
}
async function speakReply(text){
  if(!sarvamEnabled){
    const local=voicePanel()
    local.textContent=text
    if(window.speechSynthesis){
      const msg=new SpeechSynthesisUtterance(text)
      msg.lang=lang+'-IN'
      speechSynthesis.cancel()
      speechSynthesis.speak(msg)
    }
    setTimeout(()=>local.remove(),8000)
    return
  }
  stopReply()
  const id=replyId
  const panel=voicePanel()
  panel.textContent='Sarvam · Bulbul is preparing your reply…'
  playing=true
  syncVoice()
  try{
    const {audio}=await sarvamRequest('speak',text)
    if(id!==replyId)return
    const player=replyAudio=new Audio('data:audio/wav;base64,'+audio)
    panel.innerHTML='<b>Bulbul v3</b> · '+esc(text)
    player.onended=()=>{if(id===replyId){stopReply();setTimeout(()=>{if(!playing)panel.remove()},5000)}}
    player.onerror=()=>{if(id===replyId){panel.textContent='Bulbul audio could not be played.';stopReply()}}
    try{await player.play()}catch{
      if(id===replyId){player.controls=true;panel.append(player)}
    }
  }catch(e){
    if(id!==replyId)return
    stopReply()
    panel.textContent='Bulbul · '+e.message
  }
}
function expenseReply(){
  const total=s.log[0].cost
  speakReply(phrase('Logged '+total+' rupees. Your balance is '+s.balance+' rupees.',
    total+' रुपये का खर्च दर्ज हुआ। अब आपके पास '+s.balance+' रुपये बचे हैं।',
    total+' টাকা খরচ যোগ হয়েছে। এখন বাকি '+s.balance+' টাকা।'))
}
function answerVoice(input){
  if(!/बजट|बचे|बाकी|बैलेंस|budget|balance|left|বাজেট|বাকি/i.test(input))return false
  $('status').textContent=(sarvamEnabled?'Saaras v4 · ':'')+input
  speakReply(phrase('You have '+s.balance+' rupees left. Today you can spend '+daily+' rupees.',
   'आपके पास '+s.balance+' रुपये बचे हैं। आज का बजट '+daily+' रुपये है।',
   'আপনার কাছে '+s.balance+' টাকা আছে। আজকের বাজেট '+daily+' টাকা।'))
  return true
}
async function recordVoice(){
  if(recorder?.state==='recording'){recorder.stop();return}
  stopReply()
  const button=modal.querySelector('[onclick="listen()"]'),status=$('status'),field=$('speech')
  let stream
  button.disabled=true
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(!modal.open||!field.isConnected){stream.getTracks().forEach(t=>t.stop());return}
    const r=recorder=new MediaRecorder(stream)
    const chunks=[]
    r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    const timeout=setTimeout(()=>{if(r.state==='recording')r.stop()},20000)
    r.onstop=async()=>{
      clearTimeout(timeout)
      stream.getTracks().forEach(t=>t.stop())
      if(!modal.open||!field.isConnected||recorder!==r)return
      recorder=null
      button.disabled=true
      status.textContent='Saaras v4 · Transcribing…'
      try{
        const data=await sarvamRequest('listen',new Blob(chunks,{type:chunks[0]?.type||r.mimeType}))
        if(!modal.open||!field.isConnected)return
        field.value=data.transcript
        await parseInput()
      }catch(e){status.textContent='Saaras · '+e.message}
      finally{button.disabled=false;button.textContent='Speak now'}
    }
    r.start()
    button.textContent='Stop & send'
    status.textContent='Recording · 20 seconds maximum'
  }catch{
    stream?.getTracks().forEach(t=>t.stop())
    status.textContent='Microphone unavailable. Allow microphone access in Chrome on localhost.'
  }finally{button.disabled=false}
}
modal.addEventListener('close',()=>{
  if(recorder?.state==='recording')recorder.stop()
  recorder=null
  if(modal.querySelector('.voicePanel')){modal.querySelector('.voicePanel').remove();if(!root.querySelector('.voicePanel'))stopReply()}
})
function setLanguage(value){if(sarvamEnabled)stopReply();lang=value;if(me)return changeAccount('profile',{avatar:me.avatar,name:me.name,lang});localStorage.lang=value;render()}
