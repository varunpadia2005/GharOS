const {createWorker,PSM}=require('tesseract.js')
const {langPath}=require('@tesseract.js-data/eng')
let busy=false
function receiptText(text){
 const items=[]
 let total=0
 for(const raw of text.split(/\r?\n/)){
  const row=raw.trim().replace(/\s+/g,' ')
  const match=row.match(/^(.+?)\s+(?:rs\.?\s*|₹\s*)?([0-9,]+(?:\.\d{1,2})?)$/i)
  if(!match)continue
  const label=match[1].trim(),price=Number(match[2].replaceAll(',',''))
  if(!Number.isFinite(price))continue
  if(/^(?:grand\s*)?total\b|^amount (?:due|paid)|^net (?:payable|amount)/i.test(label)){
   total=price
   continue
  }
  if(/gst|sub.?total|discount|cash|balance|change|round|tax|payment|phone|invoice|upi|bill no|tender|card|^date/i.test(label))continue
  const parts=label.match(/^(.+?)\s+(\d+(?:\.\d+)?\s*(?:g|kg|ml|l|litres?|pcs?|pkts?|packs?)?)$/i)
  const name=(parts?.[1]||label).replace(/^\d+[.)]?\s+/,'')
  if(/[a-z]{2}/i.test(name))items.push({name,quantity:parts?.[2]||'Check quantity'})
 }
 return {items,total,ocr:true}
}
async function receipt(image){
 if(busy)return {error:'Another receipt is being read. Please retry shortly.'}
 if(!/^data:image\/jpeg;base64,/.test(image))return {error:'Select a valid receipt photo.'}
 busy=true
 let worker
 try{
  worker=await createWorker('eng',1,{langPath,cacheMethod:'none',errorHandler:()=>{}})
  await worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_BLOCK})
  const {data}=await worker.recognize(Buffer.from(image.split(',')[1],'base64'))
  return receiptText(data.text)
 }finally{
  if(worker)await worker.terminate()
  busy=false
 }
}
module.exports={receipt,receiptText}
