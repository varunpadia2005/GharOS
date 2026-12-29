let visionEnabled=false,accountData=null,me=null,saving=false
const online=location.protocol!=='file:'&&!location.pathname.endsWith('/GharOS.html')
const owner=()=>me?.role==='Owner'
const viewer=()=>me?.role==='Viewer'
async function api(action,payload={}){
 if(!navigator.onLine)throw Error('Reconnect to use your shared household.')
 const res=await fetch('/account',{method:'POST',headers:{'Content-Type':'application/json','X-GharOS':'account'},body:JSON.stringify({action,id:me?.id,...payload})})
 const data=await res.json()
 if(!res.ok){
  if(res.status===401&&me)location.reload()
  throw Error(data.error)
 }
 return data
}
const languages=v=>'<label>Preferred language<select name="lang">'+[['en','English'],['hi','हिन्दी'],['bn','বাংলা']].map(([k,l])=>'<option value="'+k+'" '+(v===k?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'
const inputField=(name,label,type='text',value='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" required maxlength="${type==='password'?256:48}" ${type==='password'?'minlength="12"':''}></label>`
function authScreen(mode='login'){
 document.body.classList.add('gate')
 const login=mode==='login',join=mode==='join'
 const title=login?'Welcome back':join?'Join your household':'Create a household'
 root.innerHTML=`<section class="welcome"><div class="brand">${icon('house')}<div>Ghar<span>OS</span></div></div><h1>Ghar ka hisaab.<br>Ghar ki bachat.</h1><p>One shared budget, pantry and savings plan for the whole family.</p>${houseSVG}</section>
 <section class="signin"><div class="tag">Household access</div><h2>${title}</h2><div class="tabs">${['login','create','join'].map((a,i)=>btn(['Sign in','Create home','Join home'][i],"authScreen('"+a+"')",'',mode===a?'active':'')).join('')}</div>
 <form id="access">
 ${login?'':inputField('name','Your display name')+(join?inputField('code','Single-use invite code'):inputField('home','Household name'))}
 <label>Username<input name="handle" required minlength="3" maxlength="32" autocomplete="username" placeholder="e.g. varun_01"></label>
 <label>Password<input name="password" required type="password" minlength="12" maxlength="256" placeholder="At least 12 characters" autocomplete="${login?'current-password':'new-password'}"></label>
 ${login?'':languages('en')}
 ${mode==='create'?'<label class="sample"><input name="sample" type="checkbox"> Start with the ₹2,500 example budget and pantry</label>':''}
 <p role="alert" id="authError"></p><button class="primary">${login?'Sign in':title}${icon('arrow-right')}</button>
 </form>${installButton()}${btn('Explore local demo','startDemo()','play','link')}<small>Use a unique password. For demos, use sample data.</small></section>`
 lucide.createIcons()
 $('access').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target,data=Object.fromEntries(new FormData(form))
  data.sample=data.sample==='on'
  form.querySelector('button').disabled=true
  try{
   const result=await api(mode,data)
   await enterAccount(result)
   if(mode==='create'&&!data.sample)settings()
  }catch(err){if($('authError'))$('authError').textContent=err.message}
  finally{form.querySelector('button').disabled=false}
 }
}
function startDemo(){
 document.body.classList.remove('gate')
 sarvamEnabled=false
 render()
}
function adopt(data){
 accountData=data
 me=data.people.find(x=>x.id===data.id)
 user=me.name
 s=data.state
 s.members=data.people.map(x=>x.name)
}
async function enterAccount(data){
 page=routeIndex()
 adopt(data)
 lang=me.lang
 document.body.classList.remove('gate')
 sarvamEnabled=!!data.features?.voice
 visionEnabled=!!data.features?.vision
 render()
}
window.addEventListener('hashchange',()=>{
 if(online&&/^#join=[A-Za-z0-9_-]{32}$/.test(location.hash))location.reload()
})
async function boot(){
 if(!online)return startDemo()
 try{
  const data=await api('current')
  const invite=location.hash.match(/^#join=([A-Za-z0-9_-]{32})$/)?.[1]
  if(data){
   await enterAccount(data)
   if(invite)show('Family invitation','<p>Sign out to join with a new account. Your current household stays separate.</p>'+btn('Sign out and join','joinAfterLogout()'))
  }else if(invite){
   history.replaceState(null,'','/')
   authScreen('join')
   $('access').elements.code.value=invite
  }else authScreen()
 }catch{
  authScreen()
  $('authError').dataset.offline='true'
  $('authError').textContent='Cannot reach your household. Reconnect or explore the local demo.'
 }
}
let checking=false
async function refreshAccount(){
 if(checking||!me||saving||document.hidden||document.querySelector('.voicePanel'))return
 try{
  checking=true
  const before=accountData,data=await api('current',{version:before.version,day:before.insights?.day})
  if(data?.unchanged)return
  if(!data||data.id!==me.id)return location.reload()
  if(!saving&&before===accountData&&(data.version!==before.version||data.insights?.day!==before.insights?.day)&&(!modal.open||data.people.find(x=>x.id===data.id).role!==me.role)){
   modal.close();adopt(data);render()
  }
 }catch{}finally{checking=false}
}
setInterval(refreshAccount,location.hostname.endsWith('.vercel.app')?45000:7000)
window.addEventListener('focus',refreshAccount)
async function joinAfterLogout(){
 await api('logout')
 location.reload()
}
async function signOut(){
 if(saving)return
 try{if(me)await api('logout');location.replace('/')}catch{alert('Could not sign out. Reconnect and try again.')}
}
async function changeAccount(action,payload){
 try{
  const result=await api(action,payload)
  adopt(result)
  if(action==='profile')lang=me.lang
  modal.close();render()
 }catch(e){alert(e.message)}
}
async function saveAccount(kind,extra){
 const payload={version:accountData.version}
 if(kind==='budget')for(const k of ['balance','bills','travel','minimum','reserve','end'])payload[k]=s[k]
 if(kind==='entry')Object.assign(payload,{name:s.log[0].name,cost:s.log[0].cost,stock:s.stock,kind:s.log[0].kind,category:s.log[0].category})
 saving=true
 modal.close()
 root.inert=nav.inert=true
 try{
  const result=await api(kind,{...payload,...extra})
  adopt(result);render()
  return true
 }catch(err){
  try{const data=await api('current');if(!data||data.id!==me.id)return location.reload();adopt(data);render()}catch{location.reload()}
  alert(err.message)
  return false
 }finally{root.inert=nav.inert=saving=false}
}
function familyView(log){
 const people=accountData.people.map(p=>{
  const mine=p.id===me.id
  const spent=s.log.filter(item=>item.byId===p.id).reduce((a,x)=>a+x.cost,0)
  const role=p.role==='Viewer'?'Member':'Viewer'
  return `<section class="card member"><div class="row"><span class="portrait">${p.avatar}</span><div><h3>${esc(p.name)}${mine?' (you)':''}</h3><small>${p.role} · ${{en:'English',hi:'हिन्दी',bn:'বাংলা'}[p.lang]}</small></div></div><p>${cash(spent)} logged</p>
  ${mine?btn('Edit profile','profileForm()','pencil','link'):owner()?'<div class="row">'+btn('Make '+role,"changeAccount('role',{target:"+p.id+",role:'"+role+"'})",'','link')+btn('Remove','removeProfile('+p.id+')','','remove')+'</div>':''}</section>`
 }).join('')
 return `<div class="card familyHead"><h2>${esc(accountData.home)}</h2><p>Owners manage the budget and access. Members log expenses and manage groceries. Viewers have read-only access.</p><div class="row">${owner()?btn('Invite someone','inviteForm()','user-plus','primary'):''}${btn('Change password','passwordForm()','key-round','link')}${btn('Sign out','signOut()','log-out','link')}</div></div><div class="grid">${people}</div><section class="card"><h2>Shared activity</h2>${log}</section>`
}
function removeProfile(target){
 if(confirm('Remove this account and sign it out? Its household activity will be retained.'))changeAccount('remove',{target})
}
function profileForm(){
 show('Your profile','<p>@'+esc(accountData.handle)+' · '+me.role+'</p><form id="profile">'+inputField('name','Display name','text',me.name)+languages(me.lang)+'<label>Avatar<select name="avatar">'+['🌿','🌻','🪷','🐯','🦚','🌙','☀️','🦋'].map(v=>'<option '+(v===me.avatar?'selected':'')+'>'+v+'</option>').join('')+'</select></label><button class="primary">Save profile</button></form>')
 $('profile').onsubmit=e=>{e.preventDefault();changeAccount('profile',Object.fromEntries(new FormData(e.target)))}
}
function passwordForm(){
 show('Change password','<form id="passwordForm">'+inputField('old','Current password','password')+inputField('password','New password · 12+ characters','password')+'<p>Other sessions will be signed out.</p><button class="primary">Update password</button></form>')
 $('passwordForm').onsubmit=e=>{e.preventDefault();changeAccount('password',Object.fromEntries(new FormData(e.target)))}
}
function inviteForm(){
 show('Invite someone','<p>Share a single-use code privately. It expires in 24 hours. Choose Join home on this site in another browser or device.</p><label>Access<select id="accessRole"><option>Member</option><option>Viewer</option></select></label>'+btn('Create invite','createInvite()','key-round','primary')+btn('Revoke all unused invites',"changeAccount('revoke',{})",'','link'))
}
async function createInvite(){
 try{
  const {code}=await api('invite',{role:$('accessRole').value})
  show('Invite ready','<p>Valid once for 24 hours.</p><input readonly id="inviteCode" value="'+code+'">'+btn('Copy code','copyInvite(this,false)','copy')+btn('Copy invite link','copyInvite(this,true)','link','primary')+'<small>Share privately. Anyone with the link can use this invitation once.</small>')
 }catch(e){alert(e.message)}
}
async function copyInvite(button,link){
 const code=$('inviteCode').value
 const value=link?location.origin+'/#join='+code:code
 try{await navigator.clipboard.writeText(value);button.textContent='Copied'}
 catch{prompt('Copy this invitation',value)}
}
