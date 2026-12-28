function morePages(){
  show('More',btn('Shopping','go(6)','shopping-basket')+btn('Fridge Rescue','go(4)','cooking-pot')+btn('Family','go(5)','users')+btn('Settings','settings()','settings')+installButton())
}
let recognition
modal.addEventListener('close',()=>{recognition?.abort();recognition=null})
function listen(){
  if(sarvamEnabled)return recordVoice()
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
  const status=$('status'), field=$('speech')
  if(!Speech)return status.textContent='Speech unavailable. Type your entry below.'
  recognition?.abort()
  const r=recognition=new Speech()
  r.lang=lang+'-IN'
  r.onresult=e=>{
    if(!modal.open||!field.isConnected||r!==recognition)return
    field.value=e.results[0][0].transcript
    recognition=null
    parseInput()
  }
  r.onerror=()=>{if(r===recognition)status.textContent='Could not hear you. Check microphone access or type your entry.'}
  try{r.start();status.textContent='Listening…'}catch{r.onerror()}
}
async function quickExpense(input){
  const text=input.trim().replace(/[०-९০-৯]/g,c=>String(c.charCodeAt(0)-(c<'০'?2406:2534)))
  const match=text.match(/^([\p{L}\p{M} ]{2,40}?)\s+(?:₹\s*|rs\.?\s*)?(\d{1,6})(?:\s*(?:rupees|रुपये|টাকা))?[.।]?$/iu)
  if(!match||!+match[2])return false
  const name=match[1].trim(),cost=+match[2]
  if(!name||/\b(?:kg|litre|gram|kilo|and)\b/i.test(name))return false
  logItem(name,cost,'expense',$('category')?.value||'Groceries')
  page=0
  if(!await save('entry',{quick:true}))return true
  const record=s.log[0]
  if(sarvamEnabled)expenseReply()
  scrollTo(0,0)
  document.querySelector('.notice')?.remove()
  const notice=document.createElement('div')
  notice.className='notice'
  notice.setAttribute('role','status')
  notice.innerHTML=esc(name)+' · '+cash(cost)+' logged <button>Undo</button>'
  notice.querySelector('button').onclick=()=>{
    if(me){notice.remove();return save('undo',{item:record.id})}
    const idx=s.log.indexOf(record)
    if(idx>=0){s.log.splice(idx,1);s.balance+=cost;save()}
    notice.remove()
  }
  document.body.append(notice)
  setTimeout(()=>notice.remove(),12000)
  return true
}
function markSavings(amount){
  s.saved+=amount
  if(amount<=0)return
  const day=today()
  if(s.lastSaved===day)return
  s.streak=s.lastSaved===day-1?s.streak+1:1
  s.lastSaved=day
}
function plant(){
  const streak=s.lastSaved>=today()-1?s.streak:0
  const count=streak?1+(streak-1)%30:0
  let leaves=''
  for(let i=0;i<count;i++){
    const y=88-i*68/Math.max(6,count)
    leaves+='<g transform="translate(60 '+y+') scale('+(i%2?-1:1)+' 1)"><path class="leaf" fill="'+['#26875f','#61aa5a','#128170'][i%3]+'" d="M0 0Q-2-24-32-21Q-29 4 0 0"/><path d="M0 0L-22-15" stroke="#b1d78a"/></g>'
  }
  return `<div class="plant"><svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="121" rx="36" ry="5" fill="#dfebdc"/><path d="M60 102V${88-Math.max(0,count-1)*68/Math.max(6,count)}" stroke="#368058" stroke-width="3"/>${leaves}<path fill="#ca7049" d="M37 98H83L78 120H42Z"/><rect x="33" y="92" width="54" height="9" rx="3" fill="#ee9760"/></svg><div><h3>${streak}-day savings streak</h3><p>${streak>30?Math.floor((streak-1)/30)+' full 30-leaf plants grown. ':''}Confirm a meal with positive savings to grow one leaf each day.</p></div></div>`
}
let conditions,weatherMessage='Enable weather',weatherTimer
function scene(){
  return houseSVG+'<div class="weather"><button onclick="weatherOptions()" id="weatherChip">Enable weather</button></div>'
}
function weatherOptions(){
  show('Local weather','<p>Use your location to show current conditions. Only coordinates rounded to two decimal places are sent to <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>. Updates every 15 minutes while this page is open.</p>'+btn('Use my location','locate()','map-pin','primary')+btn('Turn off weather','stopWeather()'))
}
let weatherRequest=0
function stopWeather(){
  weatherRequest++
  clearInterval(weatherTimer)
  conditions=null
  weatherMessage='Enable weather'
  modal.close()
  refreshSky()
}
function locate(){
  stopWeather()
  const token=weatherRequest
  weatherMessage='Locating…'
  refreshSky()
  const fail=()=>{if(token===weatherRequest){weatherMessage='Location unavailable · Retry';refreshSky()}}
  if(!navigator.geolocation)return fail()
  navigator.geolocation.getCurrentPosition(({coords})=>{
    if(token!==weatherRequest)return
    const url='https://api.open-meteo.com/v1/forecast?latitude='+coords.latitude.toFixed(2)+'&longitude='+coords.longitude.toFixed(2)+'&current=temperature_2m,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=2'
    async function update(){
      try{
        const response=await fetch(url,{signal:AbortSignal.timeout(12000)})
        if(!response.ok)throw Error()
        const data=await response.json()
        if(token!==weatherRequest)return
        const {temperature_2m,weather_code:c}=data.current
        if(!Number.isFinite(temperature_2m)||!Number.isFinite(c))throw Error()
        const kind=c>=95?'storm':c>=71&&c<=77||c===85||c===86?'snow':c>=51?'rain':c>=45?'fog':c>=2?'cloud':'clear'
        conditions={kind,daily:data.daily}
        weatherMessage=({storm:'⛈️ Storm',rain:'🌧️ Rain',snow:'🌨️ Snow',fog:'🌫️ Fog',cloud:'☁️ Cloudy',clear:'Clear'})[kind]+' · '+Math.round(temperature_2m)+'°C outside'
      }catch{
        if(token!==weatherRequest)return
        conditions=null
        weatherMessage='Weather unavailable · Retry'
      }
      refreshSky()
    }
    update()
    weatherTimer=setInterval(update,900000)
  },fail,{timeout:12000,maximumAge:300000})
}
function refreshSky(now=new Date()){
  const hero=document.querySelector('.hero')
  if(!hero)return
  const find=q=>hero.querySelector(q)
  const hour=now.getHours()+now.getMinutes()/60
  const time=(text,fallback)=>text?Number(text.slice(11,13))+Number(text.slice(14,16))/60:fallback
  const rise=time(conditions?.daily?.sunrise?.[0],6),set=time(conditions?.daily?.sunset?.[0],18)
  const night=hour<rise||hour>=set
  const phase=hour>=rise-.6&&hour<rise+1?'dawn':hour>=set-1&&hour<set+.6?'dusk':night?'night':'day'
  hero.dataset.phase=phase
  hero.dataset.dark=night
  hero.dataset.weather=conditions?.kind||'clear'
  find('.rooster').style.display=hour>=5&&hour<8?'block':'none'
  const fraction=night?((hour-set+24)%24)/(24-set+rise):(hour-rise)/(set-rise)
  find('.orbit').setAttribute('transform','translate('+(74+fraction*290)+' '+(115-70*Math.sin(Math.PI*fraction))+')')
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  if(!find('.stars').childElementCount){
    find('.stars').innerHTML=repeat(36,i=>`<circle cx="${(i*83)%420}" cy="${7+(i*37)%106}" r="${i%3*.48+.65}" fill="#fff" style="animation-delay:-${i*.32}s"/>`)
    find('.flock').innerHTML=repeat(4,i=>`<g class="bird" style="--speed:${12+i*4}s;--delay:-${3+i*6}s"><g transform="translate(0 ${28+i*16})"><path d="M-10 -4Q-4-5 0 1Q4-5 10-4" fill="none" stroke="#365454" stroke-width="2"/></g></g>`)
  }
  const fx=find('.weatherFX')
  if(fx.dataset.kind!==hero.dataset.weather){
    const kind=fx.dataset.kind=hero.dataset.weather
    fx.innerHTML=kind==='fog'?repeat(5,i=>`<ellipse cx="${i*90}" cy="${100+i*27}" rx="175" ry="23" fill="white" opacity=".28" style="animation-delay:-${i}s"/>`):['snow','rain','storm'].includes(kind)?repeat(64,i=>{
      const x=(i*137)%445,y=(i*43)%260
      const style='style="animation-delay:-'+i*.23+'s"'
      return kind==='snow'?`<circle cx="${x}" cy="${y}" r="${1+i%3}" fill="white" ${style}/>`:`<path d="M${x} ${y}l-4 13" stroke="#6297b9" opacity=".78" stroke-width="1.7" ${style}/>`
    }):''
  }
  $('weatherChip').textContent=weatherMessage
  find('.weather').querySelector('a')?.remove()
  if(conditions)find('.weather').insertAdjacentHTML('beforeend','<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>')
}
setInterval(()=>refreshSky(),60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSky()})
