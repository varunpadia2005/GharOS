const insights=()=>me?accountData.insights:moneyInsights(s,-new Date().getTimezoneOffset())
function nextStep(m){
 const x=m.leak?.name
 if(x==='Food')return phrase('Try one pantry meal before ordering.','ऑर्डर करने से पहले घर के सामान से खाना बनाएं।','অর্ডার করার আগে ঘরের উপকরণ দিয়ে রান্না করুন।')
 if(x==='Shopping')return phrase('Test your next purchase against essentials before checkout.','खरीदने से पहले ज़रूरी खर्चों की जाँच करें।','কেনার আগে প্রয়োজনীয় খরচ যাচাই করুন।')
 if(x==='Subscriptions')return phrase('Check for unused renewals before the next billing date.','अगले बिल से पहले बेकार सदस्यता जाँचें।','পরের বিলের আগে অব্যবহৃত সাবস্ক্রিপশন দেখুন।')
 if(x==='Entertainment')return phrase('Set a limit for your next outing.','अगली बार बाहर जाने का बजट तय करें।','পরের বার বাইরে যাওয়ার বাজেট ঠিক করুন।')
 return ''
}
function savingTip(m){
 const x=m.leak
 if(!x)return 'Log food, shopping, entertainment or subscription costs to spot flexible spending.'
 return x.name+' · '+cash(x.total)+' this month. '+(x.before?'Last month '+cash(x.before)+'. ':'')+'A 20% cut could free up '+cash(m.potential)+'.'
}
function savingsHub(){
 const m=insights(),bill=m.due[0],g=m.goals.find(x=>x.saved<x.cost)
 return `<section class="card pulseHub">
 <div class="line"><div><div class="tag">GharOS v3 · ${m.month}</div><h2>Savings impact</h2></div>${btn('Monthly report','reportView()','chart-column','link')}</div>
 <div class="metrics"><div><small>Spent</small><strong>${cash(m.spent[0])}</strong></div><div><small>Rescue savings</small><strong>${cash(m.saved[0])}</strong></div><div><small>Possible cut</small><strong>${cash(m.potential)}</strong></div></div>
 <div class="row advice"><button class="score" style="--points:${m.score}%" onclick="scoreView()" aria-label="Financial health ${m.score} out of 100"><b>${m.score}<small>/100</small></b></button>
 <div><b>Spending check</b><p>${esc(savingTip(m))} ${esc(nextStep(m))}</p>${btn('How is my score calculated?','scoreView()','','link')}</div></div>
 <div class="targets"><button onclick="targets(true)">${icon('target')}<span>Savings goals<small>${g?esc(g.name)+' · '+cash(g.saved)+' of '+cash(g.cost):m.goals.length?'All goals reached':'Set a target'}</small></span></button>
 <button onclick="targets(false)" class="${bill&&bill.day<=today()+3?'nearDue':''}">${icon('calendar-days')}<span>Bill reminders<small>${bill?esc(bill.name)+' · '+dueLabel(bill):'No pending bills'}</small></span></button></div></section>`
}
function dueLabel(b){
 const n=b.day-today()
 return n<0?-n+' days overdue':n===0?'Due today':'Due in '+n+' days'
}
function scoreView(){
 const m=insights()
 show('Financial health · '+m.score+'/100','<p>A household planning score based on your entries. Missing targets earn no progress points.</p>'+m.factors.map(([name,value,max],i)=>'<div class="entry">'+line('<b>'+name+'</b>',value+' / '+max)+'<progress value="'+value+'" max="'+max+'"></progress><small>'+['Share of remaining daily essentials covered after reservations. Set your minimum and payday in Settings.','Full points when a positive reserve, bills and travel fit in the balance.','No overdue reminders, balance covers bills and upcoming bills through payday fit the bills allocation.','Average percentage funded across all savings goals.'][i]+'</small></div>').join(''))
}
function targets(goal){
 const m=insights(),list=goal?m.goals:[...m.due,...(s.reminders||[]).filter(x=>x.paid)]
 const form='<form id="newTarget">'+field(goal?'Goal name':'Bill name','targetName','','text')+field(goal?'Target (₹)':'Amount (₹)','targetCost','','number',1)+(goal?'':field('Due date','targetDay',new Date(today()*86400000).toISOString().slice(0,10),'date','2000-01-01'))+'<button class="primary">'+(goal?'Create goal':'Add reminder')+'</button></form>'
 show(goal?'Savings goals':'Bill reminders','<p>'+(goal?'Setting money aside reduces the available balance. It is not an expense.':'In-app reminders. Marking paid clears a reminder only. Log the payment separately and adjust reserved bills in Settings.')+'</p>'+list.map((x,i)=>'<div class="entry"><b>'+esc(x.name)+'</b><p>'+(goal?cash(x.saved)+' / '+cash(x.cost)+'<progress max="'+x.cost+'" value="'+x.saved+'"></progress>':cash(x.cost)+' · '+new Date(x.day*86400000).toLocaleDateString('en-IN',{timeZone:'UTC'})+' · '+(x.paid?'Paid':dueLabel(x)))+'</p>'+(viewer()?'':goal&&x.saved===x.cost?'Goal reached':btn(goal?'Set aside':x.paid?'Reopen':'Mark paid','targetAction('+i+')'))+'</div>').join('')+(viewer()?'':form))
 if(viewer())return
 $('newTarget').onsubmit=e=>{
  e.preventDefault()
  operate({action:goal?'goal':'reminder',name:$('targetName').value,cost:+$('targetCost').value,day:goal?undefined:$('targetDay').valueAsNumber/86400000})
 }
 window.targetAction=i=>{
  const x=list[i]
  if(!goal)return operate({action:'settle',item:x.id})
  show('Set aside for '+esc(x.name),'<form id="deposit">'+field('Amount (₹)','fundCost','','number',1)+'<p>Unreserved balance '+cash(free)+' · Goal remaining '+cash(x.cost-x.saved)+'</p><button class="primary">Set aside</button></form>')
  $('fundCost').max=Math.max(0,Math.min(x.cost-x.saved,free))
  $('deposit').onsubmit=e=>{e.preventDefault();operate({action:'fund',item:x.id,cost:+$('fundCost').value})}
 }
}
function reportText(m){
 const top=m.breakdown[0]
 return phrase(
 'This month you spent '+m.spent[0]+' rupees. Last month you spent '+m.spent[1]+'. Food rescue saved '+m.saved[0]+' rupees, compared with '+m.saved[1]+' last month. '+(top?'Top category: '+top.name+', '+top.total+' rupees. ':'')+savingTip(m),
 'इस महीने खर्च '+m.spent[0]+' रुपये, पिछले महीने '+m.spent[1]+' रुपये। खाना बचाकर '+m.saved[0]+' रुपये बचाए। '+(top?'सबसे अधिक खर्च '+top.name+' पर '+top.total+' रुपये। ':'')+(m.leak?m.leak.name+' में बीस प्रतिशत कटौती से '+m.potential+' रुपये बच सकते हैं।':''),
 'এই মাসে খরচ '+m.spent[0]+' টাকা, গত মাসে '+m.spent[1]+' টাকা। খাবার বাঁচিয়ে সাশ্রয় '+m.saved[0]+' টাকা। '+(top?'সবচেয়ে বেশি খরচ '+top.name+' '+top.total+' টাকা। ':'')+(m.leak?m.leak.name+' খরচ কুড়ি শতাংশ কমালে '+m.potential+' টাকা বাঁচতে পারে।':''))
}
function reportView(){
 const m=insights()
 show(m.month+' · Family report','<p id="reportText">'+esc(reportText(m))+'</p>'+btn('Read aloud','readReport()','volume-2','primary')+'<p>'+esc(nextStep(m))+'</p>'+(m.spikes.length?'<section class="foot"><b>Already above last month</b>'+m.spikes.map(x=>'<p>'+esc(x.name)+' · '+cash(x.increase)+' more</p>').join('')+'</section>':'')+'<p>Month to date compared with the full previous month. Only dated entries are included.</p>'+m.breakdown.map(x=>'<div class="entry">'+line('<b>'+esc(x.name)+'</b>',cash(x.total))+'<progress max="'+m.spent[0]+'" value="'+x.total+'"></progress><small>Previous month · '+cash(x.before)+'</small></div>').join('')+'<p class="foot">Rescue savings use your confirmed avoided order costs. Possible cuts are estimates and excluded from savings.</p>')
}
async function readReport(){
 const el=$('reportText'),m=insights()
 let text=reportText(m)
 if(sarvamEnabled&&lang!=='en'){
  const top=m.breakdown[0]
  const english='This month: '+m.spent[0]+' rupees spent. Last month: '+m.spent[1]+' rupees spent. Food rescue saved '+m.saved[0]+' rupees this month. '+(top?'Top category '+top.name+' '+top.total+' rupees. ':'')+savingTip(m).replaceAll(',','')
  try{
   const out=await sarvamRequest('translate',english)
   if(out.text.match(/\d+/g)?.join()===english.match(/\d+/g)?.join())text=out.text
  }catch{}
 }
 if(el?.isConnected){el.textContent=text;speakReply(text+' '+nextStep(m))}
}

function guessCategory(name){
 for(const [key,re] of Object.entries({
 Fuel:/petrol|fuel|diesel|पेट्रोल|পেট্রোল/i,Food:/lunch|dinner|swiggy|zomato|coffee|लंच|खाना|লাঞ্চ/i,
 Rent:/rent|किराया|ভাড়া/i,Health:/doctor|medicine|hospital|दवा|ওষুধ/i,Education:/school|tuition|college|fees|स्कूल|স্কুল/i,
 Entertainment:/movie|cinema|फिल्म|সিনেমা/i,Subscriptions:/netflix|spotify|subscription/i,Travel:/taxi|uber|ola\b|bus|train|ऑटो|বাস/i,
 Bills:/electric|bill|wifi|बिल|বিল/i,Shopping:/shoes|shirt|shopping|कपड़े|জুতো/i,Groceries:/milk|sabzi|vegetable|grocery|rice|दूध|सब्ज|দুধ|সবজি/i
 }))if(re.test(name))return key
 return 'Other'
}
function reviewRows(rows){
 show('Review expenses','<form id="batchForm">'+rows.map(r=>'<fieldset><input aria-label="Expense" required maxlength="100" value="'+esc(r.name)+'"><div class="row"><input aria-label="Rupees" type="number" required min="1" max="1000000000" value="'+r.cost+'"><select aria-label="Category">'+categories.map(c=>'<option '+(c===r.category?'selected':'')+'>'+c+'</option>').join('')+'</select></div></fieldset>').join('')+'<button class="primary">Confirm expenses</button></form>')
 $('batchForm').onsubmit=async e=>{
  e.preventDefault()
  const rows=Array.from(e.target.querySelectorAll('fieldset'),f=>({name:f.elements[0].value,cost:+f.elements[1].value,category:f.elements[2].value}))
  if(await operate({action:'batch',rows})){
   const n=rows.reduce((a,x)=>a+x.cost,0)
   speakReply(phrase('Logged '+n+' rupees. Balance '+s.balance+'.',n+' रुपये दर्ज हुए। शेष '+s.balance+' रुपये।',n+' টাকা যোগ হয়েছে। বাকি '+s.balance+' টাকা।'))
  }
 }
}
async function handleMoney(input){
 const status=$('status'),text=input.trim().replace(/[०-९০-৯]/g,c=>String(c.charCodeAt(0)-(c<'০'?2406:2534)))
 const m=insights()
 function respond(kind){
  if(kind==='report'||kind==='leaks'){reportView();readReport();return true}
  if(kind==='pantry'){
   const names=soon.map(x=>x.name).join(', '),meal=meals()[0]?.[0]||''
   speakReply(names?phrase('Use soon: ','जल्द इस्तेमाल करें: ','শীঘ্রই ব্যবহার করুন: ')+names.slice(0,400)+'. '+meal:phrase('Nothing expires in the next two days.','दो दिन में कुछ खराब नहीं होने वाला है।','দুই দিনের মধ্যে কিছু মেয়াদ শেষ হচ্ছে না।'))
   return true
  }
  if(kind==='goals'||kind==='bills'){
   const goal=kind==='goals',x=goal?m.goals.find(g=>g.saved<g.cost):m.due[0]
   targets(goal)
   speakReply(x?x.name+' · '+(goal?x.cost-x.saved:x.cost)+phrase(' rupees remaining',' रुपये बाकी',' টাকা বাকি'):phrase('Nothing pending.','कुछ बाकी नहीं है।','কিছু বাকি নেই।'))
   return true
  }
  if(kind==='balance')return answerVoice('budget')
  return false
 }
 if(/afford|can i buy|सकता|सकती|क्या मैं|পারব|কিনতে|\?/i.test(text)&&await voicePurchase(text))return true
 if(/expir|pantry|kharab|खराब|एक्सपायर|মেয়াদ/i.test(text))return respond('pantry')
 if(/report|saving|leaks?|most spent|बचत|रिपोर्ट|खर्च कहाँ|সঞ্চয়|রিপোর্ট/i.test(text)&&!/\d/.test(text))return respond('report')
 if(/goal|लक्ष्य|লক্ষ্য/i.test(text)&&!/\d/.test(text))return respond('goals')
 if(/due|reminder|बिल कब|বিল কবে/i.test(text)&&!/\d/.test(text))return respond('bills')
 if(!/\d/.test(text)&&answerVoice(text))return true
 if(!/afford|खरीद|खर्च कर|ले लूं| কিন|खरीदना|kharid|^(can|buy|what|kya|क्या|কী|কি )/i.test(text)&&await quickExpense(text))return true
 if(!/(और|and |এবং|aur )/i.test(text)&&await voicePurchase(text))return true
 if(sarvamEnabled){
  status.textContent='Ghar AI · Understanding your request…'
  try{
   const data=await sarvamRequest('intent',text)
   if(!status.isConnected||!modal.open)return true
   if(respond(data.intent))return true
   if(data.intent==='afford'&&Number.isSafeInteger(data.price)&&data.price>0)return voicePurchase('afford '+data.price)
   if(data.intent==='spend'&&Array.isArray(data.rows)&&data.rows.length&&data.rows.length<=12&&data.rows.every(r=>typeof r?.name==='string'&&Number.isSafeInteger(r.cost)&&r.cost>0)){
    reviewRows(data.rows.map(r=>({...r,category:categories.includes(r.category)?r.category:guessCategory(r.name)})))
    return true
   }
  }catch{if(!status.isConnected)return true}
 }
 const parts=text.split(/\s+(?:and|aur|और|এবং|আর)\s+/i)
 const rows=parts.map(p=>p.match(/^([^\d]+?)\s+₹?(\d+)\s*(?:rupees|रुपये|টাকা)?[।.]?$/i))
 if(rows.length>1&&rows.length<=12&&rows.every(Boolean)){
  reviewRows(rows.map(([,name,cost])=>({name,cost:+cost,category:guessCategory(name)})))
  return true
 }
 if(!/\d/.test(text)||/[?？]/.test(text)){
  status.textContent='Try “monthly report”, “bills due”, “pantry expiry” or “petrol 500 and lunch 250”.'
  return true
 }
 return false
}
