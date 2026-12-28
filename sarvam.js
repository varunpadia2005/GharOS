const base='https://api.sarvam.ai/'
module.exports=async function voice(req,res){
  const key=process.env.SARVAM_API_KEY?.trim()
  res.setHeader('Content-Type','application/json')
  res.setHeader('Cache-Control','no-store')
  function send(code,data){res.writeHead(code);res.end(JSON.stringify(data))}
  if(req.url==='/voice/config')return send(200,{enabled:Boolean(key),vision:Boolean(process.env.OPENAI_API_KEY)})
  if(!key)return send(503,{error:'Sarvam is not connected on this server.'})
  if(req.method!=='POST'||req.headers['x-gharos']!=='voice')return send(403,{error:'Invalid request'})
  const stt=req.url==='/voice/listen'
  const language_code=req.headers['x-language']
  if(!['en-IN','hi-IN','bn-IN'].includes(language_code))return send(400,{error:'Select a supported language.'})
  const chunks=[]
  let length=0
  for await(const chunk of req){
    length+=chunk.length
    if(length>(stt?4000000:8000))return send(413,{error:'Try a shorter entry.'})
    chunks.push(chunk)
  }
  const raw=Buffer.concat(chunks)
  const headers={'api-subscription-key':key}
  let body
  if(req.url==='/voice/intent'||req.url==='/voice/translate'){
    const input=raw.toString().trim(),translate=req.url==='/voice/translate'
    if(!input||input.length>1200)return send(400,{error:'Try a shorter request.'})
    const payload=translate?{input,source_language_code:'en-IN',target_language_code:language_code,model:'sarvam-translate:v1'}:{
      model:'sarvam-105b-conversations',temperature:0,max_tokens:650,response_format:{type:'json_object'},
      messages:[{role:'system',content:'Classify a household utterance. Return JSON {intent,rows,price}. intent is one of spend (past expenses stated, never questions), afford (hypothetical purchase), balance, leaks (saving advice), report (monthly spending), pantry (expiry and recipes), goals, bills, unknown. For spend extract up to 12 rows {name,cost,category} using only explicit whole rupee prices, never quantities or totals twice. Category must be Groceries, Food, Travel, Fuel, Rent, Bills, Shopping, Entertainment, Subscriptions, Education, Health, Home or Other. For afford extract price in rupees. Never invent details.'},{role:'user',content:input}]
    }
    try{
      const result=await fetch(base+(translate?'translate':'v1/chat/completions'),{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(16000)})
      if(!result.ok)return send(502,{error:'Sarvam unavailable'})
      const data=await result.json()
      if(translate&&data.translated_text)return send(200,{text:data.translated_text})
      const {intent,rows,price}=JSON.parse(data.choices[0].message.content)
      return send(200,{intent,rows,price})
    }catch{return send(502,{error:'Sarvam could not read this request.'})}
  }
  if(stt){
    const type=req.headers['content-type']?.split(';')[0]
    if(!raw.length||!['audio/webm','audio/mp4','audio/ogg','audio/wav'].includes(type))return send(400,{error:'No supported audio received.'})
    body=new FormData()
    body.append('file',new Blob([raw],{type}),'speech.'+type.split('/')[1])
    body.append('model','saaras:v4')
    body.append('mode','transcribe')
    body.append('language_code',language_code)
  }else{
    const text=raw.toString().trim()
    if(!text||text.length>1800)return send(400,{error:'Try a shorter reply.'})
    headers['Content-Type']='application/json'
    body=JSON.stringify({text,language_code,model:'bulbul:v3',speaker:'shubh',output_audio_codec:'wav'})
  }
  try{
    const r=await fetch(base+(stt?'speech-to-text':'text-to-speech'),{method:'POST',headers,body,signal:AbortSignal.timeout(25000)})
    if(!r.ok)return send(502,{error:'Sarvam '+r.status+' · '+([401,403].includes(r.status)?'Check API key and model access.':r.status===429?'Check quota or retry later.':'Please retry.')})
    const data=await r.json()
    if(stt&&data.transcript?.trim())return send(200,{transcript:data.transcript.trim()})
    if(!stt&&data.audios?.[0])return send(200,{audio:data.audios[0]})
    send(422,{error:stt?'No speech detected. Try again.':'Bulbul returned no audio.'})
  }catch{send(502,{error:'Cannot reach Sarvam. Check the connection and retry.'})}
}
