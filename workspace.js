const routes=['/','/inventory','/expenses','/plan','/rescue','/family','/shopping']
const categories=['Groceries','Food','Travel','Bills','Health','Home','Rent','Fuel','Shopping','Entertainment','Education','Subscriptions','Other']
const routeIndex=()=>Math.max(0,routes.indexOf(location.pathname))
function navigate(n,historyEntry=true){
 page=n
 modal.close()
 if(me&&historyEntry&&location.pathname!==routes[n])history.pushState(null,'',routes[n])
 render()
 scrollTo(0,0)
}
window.addEventListener('popstate',()=>{if(me)navigate(routeIndex(),false)})
function categoryField(selected){
 return '<label>Category<select id="category">'+categories.map(c=>'<option '+(c===selected?'selected':'')+'>'+c+'</option>').join('')+'</select></label>'
}
function operate(op){
 if(viewer())return
 if(me){
  const {action,...payload}=op
  return saveAccount(action,payload)
 }
 try{
  householdOperation(s,{name:user,role:'Owner'},op,crypto.randomUUID())
  return save()
 }catch(e){alert(e.message)}
}
function shoppingView(){
 const items=s.shopping||[]
 const planned=items.reduce((sum,item)=>sum+item.cost,0)
 const duplicates=item=>s.stock.find(x=>x.name.toLowerCase()===item.name.toLowerCase())
 return `<section class="card block">
 <div class="line"><h2>Shopping list</h2>${viewer()?'':btn('Plan item','planItem()','plus','primary')}</div>
 <p>${items.length} planned · ${cash(planned)} estimated · ${cash(free-planned)} available after purchases</p>
 ${items.map((x,i)=>`<div class="entry line flexible"><div><b>${esc(x.name)}</b><small>${esc(x.q)} · Added by ${esc(x.by)}</small>${duplicates(x)?'<small class="stockWarning">Already in pantry · '+esc(duplicates(x).q)+'</small>':''}</div>
 <div class="row"><b>${cash(x.cost)}</b>${viewer()?'':btn('Bought','buyItem('+i+')','check','link')+btn('Remove','unplan('+i+')','','remove')}</div></div>`).join('')||'<p>Add items here before your next grocery run. Planned costs do not change your balance.</p>'}
 </section>`
}
function planItem(){
 show('Plan a purchase','<form id="planForm">'+field('Item','plannedName','','text')+field('Quantity','plannedQty','1 pack','text')+field('Estimated cost (₹)','plannedPrice',0)+'<p id="duplicate" role="status"></p><button class="primary">Add to list</button></form>')
 $('plannedName').oninput=e=>{
  const key=e.target.value.trim().toLowerCase()
  const match=s.stock.find(x=>x.name.toLowerCase()===key)
  $('duplicate').textContent=match?'Already in pantry · '+match.q:''
 }
 $('planForm').onsubmit=e=>{
  e.preventDefault()
  const name=$('plannedName').value.trim()
  if(s.shopping?.some(x=>x.name.toLowerCase()===name.toLowerCase()))return $('duplicate').textContent='Already on the shopping list.'
  operate({action:'plan',name,quantity:$('plannedQty').value,cost:Number($('plannedPrice').value)})
 }
}
function unplan(i){
 if(confirm('Remove this planned purchase?'))operate({action:'unplan',item:s.shopping[i].id})
}
function buyItem(i){
 const item=s.shopping[i]
 show('Record purchase','<form id="buyForm"><p>'+esc(item.name)+' · '+esc(item.q)+'</p>'+field('Paid (₹)','paid',item.cost)+categoryField('Groceries')+'<label class="sample"><input type="checkbox" id="restock" checked>Add to pantry</label><button class="primary">Save purchase</button></form>')
 $('buyForm').onsubmit=e=>{
  e.preventDefault()
  operate({action:'buy',item:item.id,cost:Number($('paid').value),category:$('category').value,stock:$('restock').checked})
 }
}
function ledgerView(){
 return '<section class="card block"><div class="line flexible"><h2>Expense history</h2>'+btn('Export CSV','exportLedger()','download','link')+'</div><div class="filters"><input type="search" placeholder="Search purchases or members" aria-label="Search expenses" id="searchLog" oninput="filterLog()"><select id="filterCategory" aria-label="Filter category" onchange="filterLog()"><option value="">All categories</option>'+categories.map(c=>'<option>'+c+'</option>').join('')+'</select></div><div id="results"></div></section>'
}
function expenses(){
 const search=$('searchLog').value.trim().toLowerCase(),category=$('filterCategory').value
 return s.log.filter(x=>x.kind!=='inventory'&&(x.kind||x.cost>0||x.voided)&&(!category||(x.category||'Other')===category)&&(x.name+' '+x.by).toLowerCase().includes(search))
}
function filterLog(){
 const rows=expenses()
 const totals=new Map()
 for(const x of rows)if(!x.voided)totals.set(x.category||'Other',(totals.get(x.category||'Other')||0)+x.cost)
 const total=rows.reduce((n,x)=>n+x.cost,0)
 $('results').innerHTML='<div class="foot"><b>'+cash(total)+' spent</b><p>'+[...totals].map(([name,value])=>esc(name)+' '+cash(value)).join(' · ')+'</p></div>'+ (rows.map(x=>{
 const editable=!viewer()&&!x.meal&&(!me||owner()||x.byId===me.id)&&!x.voided
 return '<div class="line entry flexible"><div><b>'+esc(x.name)+'</b><small>'+esc(x.by)+' · '+esc(x.date)+' · '+esc(x.category||'Other')+'</small>'+(x.changedBy?'<small>'+ (x.voided?'Voided':'Updated')+' by '+esc(x.changedBy)+' · was '+cash(x.previous.cost)+'</small>':'')+'</div><div class="row"><b>'+cash(x.cost)+'</b>'+(editable?btn('Edit','correctEntry('+s.log.indexOf(x)+')','','link'):'')+'</div></div>'
 }).join('')||'<p>No matching expenses.</p>')
}
function correctEntry(index){
 const x=s.log[index]
 x.id??=crypto.randomUUID()
 show('Correct expense','<form id="correction">'+field('Description','newName',x.name,'text')+field('Correct amount (₹)','newCost',x.cost)+'<p>The difference adjusts the current balance. Pantry quantities stay unchanged.</p><button class="primary">Save changes</button></form>'+btn('Void expense','voidEntry('+index+')','','remove'))
 $('correction').onsubmit=e=>{
  e.preventDefault()
  operate({action:'correct',item:x.id,name:$('newName').value,cost:Number($('newCost').value)})
 }
}
function voidEntry(index){
 if(confirm('Restore the amount to your balance and mark this entry void?'))operate({action:'correct',item:s.log[index].id,voided:true})
}
function exportLedger(){
 const cell=v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 const lines=expenses().map(x=>[x.date,x.name,x.by,x.category||'Other',x.cost,x.voided?'Void':'Recorded'].map(cell).join(','))
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(['\ufeffDate,Description,Member,Category,INR,Status\r\n'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}))
 link.download='gharos-expenses.csv'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function mealStock(m){
 const rows=m[1].map(k=>s.stock.findIndex(x=>(!x.end||x.end>=today())&&ingredientMatch(k,x.name)))
 return '<fieldset><legend>Remaining after cooking</legend><small>Enter 0 if you used the whole batch.</small>'+rows.map(i=>field(esc(s.stock[i].name),'left'+i,s.stock[i].q,'text')).join('')+'</fieldset>'
}
function updateMealStock(){
 s.stock=s.stock.filter((x,i)=>{
  const field=$('left'+i)
  if(!field)return true
  x.q=field.value.trim()
  return x.q!==''&&!/^0(?:\.0+)?\s*(?:kg|g|ml|l|slices|pcs)?$/i.test(x.q)
 })
}
const ingredientNames={tomato:'tomatoes|tamatar|टमाटर|টমেটো',rice:'chawal|चावल|চাল',milk:'doodh|दूध|দুধ',paneer:'पनीर|পনির',bread:'ब्रेड|পাউরুটি',atta:'wheat flour|आटा|আটা',egg:'anda|अंडा|ডিম',onion:'pyaaz|प्याज|পেঁয়াজ',potato:'aloo|आलू|আলু',dal:'lentils|दाल|ডাল'}
function ingredientMatch(k,name){
 return [k,...(ingredientNames[k]||'').split('|')].some(v=>v&&name.toLowerCase().includes(v))
}

function previewPurchase(price){
 return purchaseProjection(free,days,s.minimum,price)
}
function affordability(price=0){
 if(!days){
  show('Budget period ended','<p>Set the next payday and balance before checking a purchase.</p>'+btn('Budget settings','settings()'))
  return
 }
 show('Can I afford it?',`
   <p>Try a price before buying. Your balance stays unchanged.</p>
   <form id="whatIf">
   <label>Price (₹)<input id="tryPrice" type="number" min="0" max="1000000000" step="1" value="${price||''}" placeholder="Enter a price" required></label>
   <div class="presets">${[100,250,500,1000].map(v=>'<button type="button" onclick="setPrice('+v+')">'+cash(v)+'</button>').join('')}</div>
   <label>Adjust price<input id="priceSlider" type="range" min="0" step="1" max="${Math.max(1000,s.balance,price)}" value="${price}" aria-label="Adjust price"></label>
   <div id="projection" aria-live="polite"></div>
   <p>Based on ${days} days and ${cash(s.travel+s.reserve+s.bills)} set aside. Unpaid shopping list items are excluded.</p>
   ${viewer()?'':'<button class="primary">Plan this purchase</button>'}
   </form>`)
 $('tryPrice').oninput=()=>setPrice(Number($('tryPrice').value),false)
 $('priceSlider').oninput=()=>setPrice(Number($('priceSlider').value))
 $('whatIf').onsubmit=e=>{
  e.preventDefault()
  if(viewer())return
  const cost=Number($('tryPrice').value)
  planItem()
  $('plannedPrice').value=cost
  $('plannedName').focus()
 }
 setPrice(price,false)
}
function setPrice(value,replace=true){
 if(replace)$('tryPrice').value=value
 if(value>Number($('priceSlider').max)&&value<=1e9)$('priceSlider').max=value
 if(!$('tryPrice').validity.valid&&$('tryPrice').value!==''){
  $('projection').textContent='Use a positive whole rupee amount.'
  return
 }
 $('priceSlider').value=value
 const {allowance,gap,addedGap,available}=previewPurchase(value)
 const message=available<0?cash(-available)+' beyond the unreserved budget.':
   gap?cash(gap)+' below your essentials target'+(addedGap&&gap>addedGap?' · '+cash(addedGap)+' more than before.':'.'):
   cash(available-s.minimum*days)+' left after your daily essentials target.'
 $('projection').innerHTML=`<section class="projection ${gap?'tight':''}">
    <div class="line"><div>Daily budget now<h2>${cash(daily)}</h2></div><span>→</span><div>After purchase<h2>${cash(allowance)}</h2></div></div>
    <progress max="${Math.max(free,1)}" value="${Math.max(available,0)}"></progress>
    <b>${message}</b></section>`
}
async function voicePurchase(text){
 const query=text.replace(/[०-९০-৯]/g,c=>String(c.charCodeAt(0)-(c<'০'?2406:2534))).replace(/(\d),(?=\d)/g,'$1').replace(/(\d),(?=\d)/g,'$1')
 if(!/afford|kharid|can i (buy|spend)|what if|खरीद|खर्च कर|ले लूं|ले लूँ| কিন|কিনতে|খরচ কর/i.test(query))return false
 const amounts=query.match(/\d+/g)
 if(!days||amounts?.length!==1||+amounts[0]>1e9||/\d\.\d/.test(query)){
  $('status').textContent=days?'Ask about one price in whole rupees.':'Set your next payday first.'
  return true
 }
 const price=Number(amounts[0])
 const status=$('status')
 let projection
 try{projection=me?await api('projection',{price,version:accountData.version}):previewPurchase(price)}
 catch(e){status.textContent=e.message;return true}
 if(!status.isConnected||!modal.open)return true
 const {allowance,gap}=projection
 affordability(price)
 speakReply(phrase(
  'After spending '+price+' rupees, your daily budget would be '+allowance+' rupees.'+(gap?' Your essentials would be short by '+gap+' rupees.':''),
  price+' रुपये खर्च करने पर रोज़ का बजट '+allowance+' रुपये होगा।'+(gap?' ज़रूरी खर्चों के लिए '+gap+' रुपये कम पड़ेंगे।':''),
  price+' টাকা খরচ করলে প্রতিদিনের বাজেট হবে '+allowance+' টাকা।'+(gap?' প্রয়োজনীয় খরচের জন্য '+gap+' টাকা কম পড়বে।':'')
 ))
 return true
}
