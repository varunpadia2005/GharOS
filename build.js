const fs = require('node:fs')
const read = file => fs.readFileSync(file,'utf8')
const assets = {
  '/icons.js':'node_modules/lucide/dist/umd/lucide.min.js',
  '/gsap.js':'node_modules/gsap/dist/gsap.min.js',
  '/motion.js':'motion.js',
  '/house.js':'home.svg',
  '/living.js':'living.js',
  '/voice.js':'voice.js',
  '/family.js':'family.js',
  '/household.js':'household.js',
  '/workspace.js':'workspace.js',
  '/install.js':'install.js',
  '/insights.js':'insights.js',
  '/hackathon.js':'hackathon.js',
  '/app.js':'app.js'
}
// Bundle just the Lucide icons referenced by the application.
function iconBundle(){
 const {icons}=require('lucide')
 const used={}
 for(const file of Object.values(assets).filter(f=>f.endsWith('.js')&&!f.startsWith('node_modules'))){
  for(const [,name] of read(file).matchAll(/['"]([a-z][a-z0-9-]*)['"]/g)){
   const key=name.replace(/(^|-)([a-z0-9])/g,(_,sep,c)=>c.toUpperCase())
   if(Object.hasOwn(icons,key))used[name]=icons[key]
  }
 }
 function renderIcons(){
  for(const placeholder of document.querySelectorAll('i[data-lucide]')){
   const name=placeholder.dataset.lucide
   if(!shapes[name])continue
   const make=(tag,attrs)=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
    return el
   }
   const svg=make('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true,class:'lucide lucide-'+name})
   for(const [tag,attrs] of shapes[name])svg.append(make(tag,attrs))
   placeholder.replaceWith(svg)
  }
 }
 return '/*! '+read('node_modules/lucide/LICENSE')+' */\nconst lucide=(()=>{const shapes='+JSON.stringify(used)+';return {createIcons:'+renderIcons.toString()+'}})()'
}
module.exports = assets
Object.defineProperty(assets,'iconBundle',{value:iconBundle})
if (require.main === module) {
  const html = read('index.html').replace(/<script id="entrypoint">.*?<\/script>/,'')
    .replace('<!--sky-->',read('sky.css'))
    .replace(/<script src="([^"]+)"><\/script>/g, (_,src) =>
      '<script>'+(src==='/icons.js'?iconBundle():src==='/house.js'?'const houseSVG='+JSON.stringify(read('home.svg')):read(assets[src])).replace(/<\/script/gi,'<\\/script')+'</script>')
  fs.writeFileSync('GharOS.html',html.replace(/\r\n/g,'\n'))
}
