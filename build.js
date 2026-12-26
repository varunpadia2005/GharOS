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
  '/app.js':'app.js'
}
module.exports = assets
if (require.main === module) {
  const html = read('index.html').replace(/<script id="entrypoint">.*?<\/script>/,'')
    .replace('<!--sky-->',read('sky.css'))
    .replace(/<script src="([^"]+)"><\/script>/g, (_,src) =>
      '<script>'+(src==='/house.js'?'const houseSVG='+JSON.stringify(read('home.svg')):read(assets[src])).replace(/<\/script/gi,'<\\/script')+'</script>')
  fs.writeFileSync('GharOS.html',html)
}
