const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let pageMotion, mealMotion, lastPage
const previousAmounts=new Map()
function counter(key,value){
  return `<span class="amount" data-key="${key}" data-value="${value}">${cash(value)}</span>`
}
function budgetCard(values,colors,sum){
  const jars=['Daily needs','Travel','Bills','Emergency'].map((label,i)=>{
    const deficit=i===0&&free<0
    const value=deficit?free:values[i]
    const level=Math.min(100,100*Math.abs(value)/sum)
    return `<div class="allocation ${deficit?'deficit':''}" style="--ink:${deficit?'#d74438':colors[i]}">
      <div class="glass" aria-hidden="true"><div class="liquid" style="height:${level}%"><div class="wave"></div></div></div>
      <small>${deficit?'Shortfall':label}</small><b>${counter('jar'+i,value)}</b></div>`
  }).join('')
  return `<section class="card">${line('<h2>Budget overview</h2>',btn('View plan →','go(3)','','link'))}
    <div class="balance">${counter('balance',s.balance)} <small>remaining</small></div>
    <div class="jars">${jars}</div>
    <div class="line foot"><div class="row">${icon('calendar-days')}${days} days to payday</div><b>${counter('limit',daily)}/day</b></div></section>`
}
function voiceOrb(){
  return '<span aria-hidden="true" class="orb '+(playing?'talking':'')+'">'+[6,13,19,11,6].map((h,i)=>'<i style="height:'+h+'px;animation-delay:-'+i*.23+'s"></i>').join('')+'</span>'
}
function syncVoice(){
  const button=root.querySelector('.hero .primary')
  if(!button)return
  root.querySelector('.orb').classList.toggle('talking',playing)
  button.innerHTML=icon(playing?'square':'volume-2')+(playing?'Stop audio':'Play briefing')
  lucide.createIcons()
}
function roll(el){
  const key=el.dataset.key, value=Number(el.dataset.value)
  const prior=previousAmounts.get(key)
  previousAmounts.set(key,value)
  if(reduceMotion.matches||value===prior||(!value&&prior===undefined))return
  const target=cash(value)
  const start=cash(prior??0).padStart(target.length,'0')
  el.setAttribute('aria-label',target)
  el.innerHTML=Array.from(target,(ch,i)=>{
    if(!/\d/.test(ch))return ch
    const first=Number(start[i])||0
    return '<span class="slot"><span>'+[first,(first+3)%10,(first+6)%10,ch].join('<br>')+'</span></span>'
  }).join('')
  gsap.to(el.querySelectorAll('.slot span'),{yPercent:-75,duration:.64,stagger:.045,ease:'power3.out',onComplete:()=>{el.textContent=target}})
  if(prior!==undefined)gsap.from(el,{color:value>prior?'#079254':'#d03f29',duration:1.3})
}
function greeting(){
  const heading=root.querySelector('h1')
  const hour=new Date().getHours()
  const period=hour<12?0:hour<17?1:2
  const phrases=[heading.textContent,['सुप्रभात','शुभ दोपहर','शुभ संध्या'][period]+', '+user+'!', ['সুপ্রভাত','শুভ দুপুর','শুভ সন্ধ্যা'][period]+', '+user+'!']
  heading.setAttribute('aria-label',phrases[0])
  const text=document.createElement('span')
  text.textContent=phrases[0]
  heading.replaceChildren(text)
  const tl=gsap.timeline({repeat:-1,repeatDelay:5})
  for(const i of [1,2,0]){
    tl.to(text,{opacity:0,duration:.22,delay:i===1?2:1.6})
      .call(()=>{text.textContent=phrases[i]})
      .fromTo(text,{clipPath:'inset(0 100% 0 0)',opacity:1},{clipPath:'inset(0 0% 0 0)',duration:.72,ease:'steps(16)',immediateRender:false})
  }
}
let priorLevels=[]
function animatePage(){
  pageMotion?.kill()
  const entering=page!==lastPage
  lastPage=page
  pageMotion=gsap.context(()=>{
    root.querySelectorAll('.amount').forEach(roll)
    if(reduceMotion.matches)return
    if(page===0){
      greeting()
      root.querySelectorAll('.liquid').forEach((el,i)=>{
        const next=el.style.height
        gsap.fromTo(el,{height:entering?'0%':priorLevels[i]||next},{height:next,duration:.85,delay:i*.05,ease:'power2.out'})
        priorLevels[i]=next
      })
    }
    if(!entering)return
    const tl=gsap.timeline()
    tl.from(root.querySelectorAll('.hero,.actions button,.card'),{opacity:0,y:14,duration:.38,stagger:.055,ease:'power2.out',clearProps:'transform,opacity'})
    if(page===1){
      const shelf=root.querySelector('.card')
      const door=document.createElement('div')
      door.className='door'
      door.setAttribute('aria-hidden','true')
      shelf.append(door)
      tl.to(door,{rotationY:-105,opacity:0,duration:.85,ease:'power2.inOut',onComplete:()=>door.remove()},.22)
      const items=shelf.querySelectorAll('.entry')
      if(items.length)tl.from(items,{scale:.95,opacity:0,y:8,stagger:.055,duration:.38,ease:'back.out(1.5)',clearProps:'transform,opacity'},.55)
    }
  },root)
}
function potScene(meal){
  const emoji={paneer:'🧀',bread:'🍞',tomato:'🍅',rice:'🍚',milk:'🥛',atta:'🌾',potato:'🥔',onion:'🧅',egg:'🥚',dal:'🫘'}
  return '<div class="cooking" aria-hidden="true">'+meal[1].map(k=>'<span>'+emoji[k]+'</span>').join('')+'<div class="pot"><i></i><i></i><i></i>'+icon('cooking-pot')+'</div></div>'
}
function animateMeal(){
  mealMotion?.kill()
  if(reduceMotion.matches)return
  mealMotion=gsap.timeline()
    .fromTo('.cooking span', {x:i=>i?105:-105,y:-22,rotation:i=>i?45:-45,opacity:1},{x:0,y:9,rotation:0,opacity:0,scale:.55,stagger:.16,duration:.62,ease:'power2.in'})
    .from('.pot',{scale:.77,duration:.5,ease:'back.out(3)'},.54)
    .fromTo('.pot i',{y:0,opacity:.9},{y:-23,opacity:0,duration:.68,stagger:.11,repeat:1},.62)
    .from('#cook',{y:10,scale:.98,duration:.36,ease:'back.out(2)',clearProps:'transform'},.7)
}
modal.addEventListener('close',()=>mealMotion?.kill())
reduceMotion.addEventListener('change',()=>{
  mealMotion?.progress(1)
  render()
})
