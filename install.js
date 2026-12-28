let installPrompt
function installButton(){
 if(!online||!window.isSecureContext||!('serviceWorker' in navigator))return ''
 return btn('Install GharOS','installGharOS()','download','link installApp')
}
async function installGharOS(){
 if(installPrompt){
  const prompt=installPrompt
  installPrompt=null
  await prompt.prompt()
  return
 }
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 show('Install GharOS','<p>'+(apple?'Open this site in Safari. Tap Share, then Add to Home Screen. Choose Open as Web App if available and tap Add.':'Open the browser menu and select Install app or Add to Home screen. If unavailable, try Chrome or Edge.')+'</p><p>Shared budgets and voice need an internet connection. The local demo works offline after your first visit.</p>')
}
if(location.protocol!=='file:'&&!location.pathname.endsWith('/GharOS.html')&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('/sw.js').catch(()=>console.warn('Offline access unavailable'))
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
 const installed=()=>document.documentElement.classList.add('installed')
 if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)installed()
 window.addEventListener('appinstalled',()=>{installed();installPrompt=null})
 const status=document.createElement('div')
 status.className='offlineStatus'
 status.setAttribute('role','status')
 status.textContent='Offline - shared changes are unavailable'
 document.body.append(status)
 const syncStatus=()=>{status.hidden=navigator.onLine}
 syncStatus()
 window.addEventListener('offline',syncStatus)
 window.addEventListener('online',()=>{
  syncStatus()
  if(me)refreshAccount()
  else if(document.querySelector('#authError')?.dataset.offline)boot()
 })
}
