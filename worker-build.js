const fs=require('node:fs')
module.exports=function worker(local=[]){
 const hash=require('node:crypto').createHash('sha256')
 const files=local.length?['index.html','sky.css',...Object.values(require('./build'))]:['GharOS.html']
 for(const file of [...files,...fs.readdirSync('pwa').map(f=>'pwa/'+f)])hash.update(fs.readFileSync(file))
 return fs.readFileSync('pwa/sw.js','utf8').replace('__VERSION__',hash.digest('hex').slice(0,16))
  .replace('/*LOCAL*/',local.map(x=>','+JSON.stringify(x)).join(''))
}
