const fs=require('node:fs')
fs.mkdirSync('public',{recursive:true})
fs.copyFileSync('GharOS.html','public/index.html')
