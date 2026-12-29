const $=id=>document.getElementById(id), icon=i=>'<i data-lucide="'+i+'"></i>', esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const cash=n=>'₹'+n.toLocaleString('en-IN'), today=()=>Math.floor((Date.now()+(accountData?.calendarOffset??-new Date().getTimezoneOffset())*60000)/86400000)
const initial=()=>({members:['Ananya','Rahul','Meera','Arjun'],balance:2500,end:today()+12,bills:300,travel:500,reserve:300,minimum:100,stock:[['Paneer','200 g',1],['Tomatoes','500 g',2],['Bread','6 slices',2],['Milk','500 ml',3],['Rice','3 kg',60],['Atta','2 kg',40]].map(([name,q,d])=>({name,q,end:today()+d})),log:[],saved:0,rescued:0})
let s=JSON.parse(localStorage.ghar||'null')||initial(),user=sessionStorage.person||s.members[0],lang=localStorage.lang||'en',page=0,days,free,daily,soon,brief,playing=false
const links=['Overview','Inventory','Expenses','Survival Mode','Fridge Rescue','Family','Shopping'],icons=['layout-dashboard','package','wallet','shield-check','cooking-pot','users','shopping-basket']
function btn(label,fn,i='',c=''){return `<button class="${c}" onclick="${fn}">${i?icon(i):''}${label}</button>`}
function save(kind='entry',extra={}){if(me)return saveAccount(kind,extra);localStorage.ghar=JSON.stringify(s);modal.close();render();return true}
function go(n){navigate(n)}
function show(title,body){modal.innerHTML='<div class="line"><h2>'+title+'</h2>'+btn('','modal.close()','x')+'</div>'+body;modal.showModal();lucide.createIcons()}
const field=(label,id,v='',type='number',min=0)=>`<label>${label}<input required type="${type}" min="${min}" id="${id}" value="${esc(v)}"></label>`
const line=(a,b)=>'<div class="line"><div>'+a+'</div>'+b+'</div>'
const badge=(i,bg,fg)=>`<span class="badge" style="background:${bg};color:${fg}">${icon(i)}</span>`
function render(){
if(me&&location.pathname!==routes[page])history.replaceState(null,'',routes[page])
document.title=links[page]+' · GharOS'
days=Math.max(0,s.end-today());free=s.balance-s.bills-s.travel-s.reserve;daily=days?Math.floor(Math.max(0,free)/days):0
s.stock.sort((a,b)=>(a.end||Infinity)-(b.end||Infinity))
soon=s.stock.filter(x=>x.end&&x.end>=today()&&x.end<=today()+2)
const food=soon.map(x=>x.name).join(', ')
brief=({en:`You have ${cash(daily)} to spend today. ${food?'Use '+food+' soon to avoid waste.':'Check your pantry before shopping.'}`,hi:`आज का बजट ${daily} रुपये है। ${food?food+' जल्द इस्तेमाल करें।':'खरीदारी से पहले सामान जाँचें।'}`,bn:`আজকের বাজেট ${daily} টাকা। ${food?food+' শীঘ্রই ব্যবহার করুন।':'কেনাকাটার আগে মজুত দেখুন।'}`})[lang]
const gap=s.minimum*days-free
nav.innerHTML='<div class="brand">'+icon('house')+'<div>Ghar<span>OS</span></div></div>'+links.map((l,i)=>btn(l,'go('+i+')',icons[i],page===i?'active':'')).join('')+btn('Settings','settings()','settings','bottom')+btn('More','morePages()','ellipsis','more')
root.innerHTML=`<header><div><h1>${page?links[page]:('Good '+(new Date().getHours()<12?'morning':new Date().getHours()<17?'afternoon':'evening')+', '+esc(user)+'!')}</h1><p>${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div><div class="row"><select aria-label="Briefing language" onchange="setLanguage(this.value)">${['English','हिन्दी','বাংলা'].map((l,i)=>'<option value="'+['en','hi','bn'][i]+'" '+(['en','hi','bn'][i]===lang?'selected':'')+'>'+l+'</option>').join('')}</select>${btn('<span aria-label="Alerts">'+icon('bell')+'</span>','alertsView()','','bell')}${btn(me?me.avatar:esc(user[0]),'go(5)','','avatar')}</div></header>`
const warning=!days?'Budget period ended. Set a new budget.':gap>0?cash(gap)+' short of your essentials target.':''
const actions='<div class="actions">'+[['mic','Voice entry','entry(1)','#e1f3e8','#117553'],['scan-line','Scan receipt','entry(2)','#fff0d8','#ca7619'],['refrigerator','Fridge rescue','go(4)','#eee8ff','#8050ca'],['plus','Add expense','entry(0)','#e3efff','#3474bd']].map(([i,l,f,b,c])=>btn(badge(i,b,c)+l,f)).join('')+'</div>'
const stock=(all=false)=>(all?s.stock:soon).map(x=>{
const d=x.end?x.end-today():Infinity,emoji=({paneer:'🧀',tomatoes:'🍅',bread:'🍞',milk:'🥛',rice:'🍚',atta:'🌾'})[x.name.toLowerCase()]||'🥫'
return `<button class="line entry ${x.end&&d<=2?(d<=1?"urgent":"soon"):""}" style="width:100%;text-align:left" onclick="edit(${s.stock.indexOf(x)})"><div class="row"><span class="badge" style="background:#faf5e9">${emoji}</span><div>${esc(x.name)}<small>${esc(x.q)}</small></div></div><span class="pill" style="${d<=1?'background:#ffe6df;color:#b3432a':d>2?'background:#e4f4ea;color:#28674c':''}">${!x.end?'No date':d<0?'Past date':d===0?'Today':d===1?'Tomorrow':d+' days left'}</span></button>`
}).join('')||'<p>No items here yet.</p>'
const colors=['#218567','#f2b857','#8b82d6','#ef8966'],values=[Math.max(free,0),s.travel,s.bills,s.reserve],sum=values.reduce((a,b)=>a+b,0)||1
const budget=budgetCard(values,colors,sum)
const log=(page===5?s.log:s.log.slice(0,5)).map(x=>'<div class="entry">'+line('<b>'+esc(x.name)+'</b><small>'+esc(x.by)+' · '+esc(x.date)+'</small>','<b>'+cash(x.cost)+'</b>')+'</div>').join('')||'<p>New household entries will appear here.</p>'
const card=(t,b)=>'<section class="card" style="margin-top:20px"><h2>'+t+'</h2>'+b+'</section>'
let body=''
if(!page)body=`<section class="hero">${scene()}<div class="row tag"><button class="orbButton" aria-label="Voice assistant" onclick="entry(1)">${voiceOrb()}</button> Daily briefing <span class="provider">${provider()}</span></div><h2>${counter("daily",daily)} available today</h2><p>${esc(lang==='en'?brief.split('. ').slice(1).join('. '):brief)} ${warning}</p>${btn(playing?'Stop audio':'Play briefing','playBrief()' ,playing?'square':'volume-2','primary')}</section><div class="line"><h2>Quick actions</h2>${btn('Can I afford it?','affordability()','calculator','tryPrice')}</div>${actions}${savingsHub()}<div class="grid">${budget}<section class="card">${line('<h2>Use soon</h2>',btn('View inventory →','go(1)','','link'))}${stock()}</section></div>`+card('Savings & food rescue','<p>'+counter('saved',s.saved)+' confirmed savings · '+s.rescued+' meals made from pantry items</p>'+plant())+card('Recent activity',log)
if(page===1)body=actions+card('Household stock',btn('Add item','edit(-1)','plus')+stock(true))+shoppingView()
if(page===2)body=actions+savingsHub()+ledgerView()
if(page===6)body=shoppingView()
if(page===3)body=card('PocketPilot · '+days+' days',btn('Adjust budget','settings()','sliders-horizontal')+'<p>'+ (warning||'Your daily essentials target is covered.')+'</p><p>After bills, travel and emergency funds, '+cash(free)+' remains for '+s.members.length+' people. Daily household target is '+cash(s.minimum)+'.</p>')+card('Daily plan',Array.from({length:days},(_,i)=>'<div class="entry">'+line('<b>Day '+(i+1)+'</b><p>'+esc(planMeal(i))+'</p>',cash(daily+(i>=days-free%days?1:0)))+'</div>').join(''))
if(page===4)body=card('Cook from your pantry',btn(visionEnabled?'Scan fridge':'Add from photo','entry(3)','camera')+'<p>Check quantities and freshness before cooking. Estimates assume pantry staples are available.</p>'+(meals().length?'':'<p class="foot">No complete recipes yet. Try bread with paneer or tomatoes, or rice with dal.</p>')+meals().map((m,i)=>'<div class="entry"><b>'+m[0]+'</b><p>'+m[2]+'</p>'+btn('Estimate savings','rescue('+i+')','chef-hat')+'</div>').join('')+btn('Add ingredients','edit(-1)','plus'))
if(page===5)body=me?familyView(log):card('Family profiles','<p>Shared on this browser only. Select who is using GharOS.</p>'+s.members.map((m,i)=>btn(esc(m),'switchUser('+i+')',m===user?'check':'user')).join('')+'<form onsubmit="addMember(event)">'+field('New member','member','','text')+'<button>Add member</button></form>')+card('Shared activity',log)
if(!page&&s.shopping?.length)body+=shoppingView()
if(online)nav.innerHTML+=installButton()+btn(me?'Sign out':'Sign in','signOut()',me?'log-out':'log-in')
if(!online&&page===5)body='<p class="foot">For individual accounts, start the GharOS server and <a href="http://127.0.0.1:3150">sign in locally</a>.</p>'+body
if(!online&&!page)body='<div class="line foot">Offline household · Saved in this browser<a href="http://127.0.0.1:3150/">Open server app</a></div>'+body
if(online&&!me)body='<div class="line foot">Local demo · Browser only'+btn('Sign in','signOut()','','link')+'</div>'+body
root.innerHTML+=body;
if(page===2)filterLog()
if(viewer())for(const b of root.querySelectorAll('button'))if(/^(entry|edit|rescue)\(/.test(b.getAttribute('onclick')||'')){b.disabled=true;b.title='Read-only access'}
lucide.createIcons();refreshSky();animatePage()
}
function settings(){
if(me&&!owner())return show('Household access','<p>Only the owner can change the budget.</p>'+btn('My profile','go(5)'))
show('Household budget','<form onsubmit="applyBudget(event)">'+field('Remaining money (₹)','money',s.balance)+field('Days until payday','period',days||12,'number',1)+['bills','travel','reserve','minimum'].map((k,i)=>field(['Upcoming bills','Travel','Emergency reserve','Minimum daily essentials for the family'][i]+' (₹)',k,s[k])).join('')+'<button class="primary">Save budget</button></form>'+(me?'<p>Shared with everyone in your household.</p>':'<p>Starts with sample household data. Changes stay in this browser.</p>'+btn('Reset demo','resetDemo()')))
$('period').max=365
}
function resetDemo(){if(confirm('Replace all local household data with the sample family?')){s=initial();user=sessionStorage.person=s.members[0];save()}}
function applyBudget(e){e.preventDefault();s.balance=+$('money').value;s.end=today()+Number($('period').value);for(let k of ['bills','travel','reserve','minimum'])s[k]=+$(k).value;save('budget')}
function alertsView(){show('Household alerts','<p>'+esc(s.stock.filter(x=>x.end&&x.end<=today()+2).map(x=>x.name+(x.end<today()?' (past date)':'')).join(', ')||'No expiry alerts')+'</p>'+btn('Check inventory','go(1)'))}
function logItem(name,cost=0,kind='expense',category='Groceries'){s.log.unshift({id:crypto.randomUUID(),at:Date.now(),name,cost,kind,category,meal:kind==='meal',by:user,date:new Date().toLocaleDateString('en-IN')});s.balance-=cost}
function switchUser(i){user=sessionStorage.person=s.members[i];render()}
function addMember(e){e.preventDefault();let m=$('member').value.trim();if(m&&!s.members.includes(m)){s.members.push(m);save()}}
function edit(i){
let x=s.stock[i]||{}
show('Pantry item','<form id="itemForm">'+field('Name','item',x.name,'text')+field('Quantity with units','qty',x.q,'text')+field('Days until expiry (optional)','expiry',x.end?x.end-today():'')+'<button class="primary">Save item</button></form>'+(i>=0?btn('Remove from pantry','removeItem('+i+')'):''))
$('expiry').required=false
$('itemForm').onsubmit=e=>{e.preventDefault();let obj={name:$('item').value.trim(),q:$('qty').value,end:$('expiry').value?today()+Number($('expiry').value):null};if(!obj.name)return;s.stock.splice(i<0?s.stock.length:i,i<0?0:1,obj);logItem('Updated '+obj.name,0,'inventory');save()}
}
function removeItem(i){logItem('Removed '+s.stock.splice(i,1)[0].name,0,'inventory');save()}
function entry(mode){
if(viewer())return
const upload=!me?'Use a photo as a reference · Sign in on localhost for receipt scanning':mode===2?'Read an English receipt locally':visionEnabled?'Send a fridge photo to OpenAI for recognition':'Use a fridge photo as a reference · Enter visible ingredients below'

show(['Add expense','Ghar AI · Voice entry','Scan receipt','Scan fridge'][mode],(mode===1?voiceInfo()+'<p>Say “sabzi 450” to log ₹450 instantly, or “petrol 500 and lunch 250” to review both. Ask about spending, bills or pantry expiry.</p>'+btn('Speak now','listen()','mic')+'<textarea id="speech" placeholder="Milk 1 L, Atta 2 kg ₹160"></textarea>'+btn('Read entry','parseInput()'):mode?'<label>'+upload+'<input id="photo" type="file" accept="image/*" onchange="readPhoto(this,'+mode+')"></label><img id="reference" alt="Selected photo" hidden>':'')+'<p id="status"></p><form id="purchase">'+field('Description','description',mode===3?'Fridge items':mode?'Groceries':'','text')+(mode===3?'':field('Total paid (₹)','amount','')+categoryField('Groceries'))+'<label>Pantry items · one per line, optional<textarea id="items" placeholder="Milk, 1 L&#10;Atta, 2 kg"></textarea></label><p>Review before saving. Set expiry dates in Inventory.</p><button class="primary">Confirm entry</button></form>')
$('purchase').onsubmit=async e=>{
e.preventDefault()
let added=$('items').value.split('\n').map(row=>row.split(',').map(v=>v.trim())).filter(a=>a[0]).map(([name,q])=>({name,q:q||'Check quantity'}))
if($('photo')?.disabled)return
if(mode===3&&!added.length)return $('status').textContent='Add at least one item.'
let dup=added.filter(a=>s.stock.some(b=>b.name.toLowerCase()===a.name.toLowerCase()))
if(dup.length&&!confirm('Already in stock: '+dup.map(a=>a.name).join(', ')+'. Save as another batch?'))return
s.stock.push(...added);logItem($('description').value+(added.length?' · '+added.map(a=>a.name).join(', '):''),Number($('amount')?.value||0),mode===3?'inventory':'expense',$('category')?.value||'Other');if(await save()&&mode===1&&sarvamEnabled)expenseReply()
}
}
async function readPhoto(el,mode){
try{const img=await createImageBitmap(el.files[0]),c=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
if(!el.isConnected||!modal.open)return
const photo=c.toDataURL('image/jpeg',.92)
$('reference').src=photo
$('reference').hidden=false
if(!me||mode===3&&!visionEnabled){$('status').textContent='Review the photo and enter each item below.';return}
el.disabled=true
try{await parseInput(photo,mode===3)}finally{el.disabled=false}}catch{$('status').textContent='Choose a readable image.'}}
async function parseInput(image,fridge){
const status=$('status'),input=$('speech')?.value
if(!image&&!input?.trim())return status.textContent='Speak or type a purchase first.'
if(input&&!image&&await handleMoney(input))return

status.textContent='Reading…'
try{
let data=!me?{error:"Photo recognition requires the local server and an API key."}:await (await fetch('/parse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input,image,fridge})})).json()
if(!modal.open||status!==$('status'))return
if(data.error&&!image){
let str=input.replace(/[०-९০-৯]/g,c=>String(c.charCodeAt(0)-(c<'০'?2406:2534)))
let total=str.match(/(?:₹|rs\.?|inr)\s*(\d+)|(\d+)\s*(?:rupees|रुपये|টাকা)/i)
let items=[]
for(let [re,name] of [[/milk|doodh|दूध|দুধ/i,'Milk'],[/atta|आटा|आटे|আটা/i,'Atta'],[/rice|चावल|চাল/i,'Rice'],[/bread|ब्रेड|পাউরুটি/i,'Bread']]){
if(re.test(str))items.push({name,quantity:str.match(new RegExp('(?:'+re.source+')'+'\\s*(\\d+\\s*(?:kg|l|g)\\b)','i'))?.[1]||'Check quantity'})
}
data={items,total:total?.[1]||total?.[2]||0,local:true}
}
if(data.error)return status.textContent=data.error
$('items').value=data.items.map(a=>a.name+', '+(a.quantity||'Check quantity')).join('\n')
if($('amount'))$('amount').value=data.total?Math.round(data.total):''
if(sarvamEnabled&&input&&!image)speakReply(phrase('Please check the amount and confirm.', 'कृपया रकम जाँच कर पुष्टि करें।','দয়া করে টাকার অঙ্ক দেখে নিশ্চিত করুন।'))
status.textContent=(data.ocr?'Local receipt scan · Verify the total and remove incorrect lines. ':data.local?'Basic local parser. ':'')+'Check all quantities and the amount.'
}catch{status.textContent='Could not parse. Enter details manually.'}
}
function playBrief(){
if(sarvamEnabled)return playing?stopReply():speakReply(brief.replaceAll('₹','').replaceAll(',',''))
if(!window.speechSynthesis)return alert('Speech playback is unavailable in this browser.')
if(playing){speechSynthesis.cancel();playing=false;return syncVoice()}
let msg=new SpeechSynthesisUtterance(brief);msg.lang=lang+'-IN';playing=true;syncVoice()
msg.onend=()=>{playing=false;syncVoice()};msg.onerror=e=>{msg.onend();if(e.error!=='interrupted'&&e.error!=='canceled')alert('Voice unavailable. Check your installed speech languages.')};speechSynthesis.speak(msg)
}
const recipes=[['Paneer toast',['paneer','bread'],'Crumble paneer onto bread, season and toast until hot.'],['Tomato rice',['tomato','rice'],'Sauté chopped tomatoes with spices and fold into freshly cooked rice.'],['Paneer rolls',['atta','paneer'],'Make rotis from atta, pan-fry seasoned paneer and roll inside.'],['Milk toast',['milk','bread'],'Toast bread and top with warmed milk.'],['Fresh rotis',['atta'],'Knead with water, roll thinly and cook on a hot tawa.'],['Steamed rice',['rice'],'Rinse rice and simmer in water until tender.']]
recipes.push(
 ['Egg bhurji',['egg','onion'],'Soften chopped onion, add beaten eggs and stir until fully set.'],
 ['Aloo paratha',['potato','atta'],'Stuff atta dough with mashed boiled potato and cook on both sides.'],
 ['Dal khichdi',['dal','rice'],'Rinse rice and dal. Cook together with water and turmeric until soft.'],
 ['Tomato sandwich',['bread','tomato'],'Layer sliced tomatoes on bread, season and toast.'],
 ['Onion pulao',['onion','rice'],'Brown onion, add washed rice and simmer with water until tender.']
)
function meals(offset=0){return recipes.filter(m=>m[1].every(k=>s.stock.some(x=>(!x.end||x.end>=today()+offset)&&ingredientMatch(k,x.name))))}
function planMeal(i){const options=meals(i);return (options.length?options[i%options.length][0]+' · verify stock':'Restock essentials within cap')+' · '+cash(Math.floor(daily/s.members.length))+' per person (approx.)'}
function rescue(i){
let meal=meals()[i]
show(meal[0],potScene(meal)+'<form id="cook">'+field('Order you would have placed (₹)','order',320)+field('Extra ingredients purchased (₹)','extra',0) +mealStock(meal)+'<p id="estimate"></p><p>Excludes groceries already paid for. Confirm only after cooking. Extra cost will be logged.</p><button class="primary">Confirm meal and savings</button></form>')
const estimate=()=>Math.max(0,$('order').value-$('extra').value)
animateMeal();$('cook').oninput=()=>{$('estimate').textContent=cash(estimate())+' estimated avoided spending'};$('cook').oninput()
$('cook').onsubmit=e=>{e.preventDefault();updateMealStock();markSavings(estimate());s.rescued++;logItem(meal[0],+$('extra').value,'meal','Food');s.log[0].saving=estimate();page=1;save('entry',{meal:true,saving:estimate()})}
}
window.onstorage=e=>{if(!me&&e.key==='ghar'&&e.newValue&&!document.body.classList.contains('gate')){s=JSON.parse(e.newValue);modal.close();render()}}
boot()
