function moneyInsights(state,offset,now=Date.now()){
 const local=t=>new Date(t+offset*60000)
 const d=local(now),day=Math.floor((now+offset*60000)/86400000)
 const month=t=>local(t).getUTCFullYear()*12+local(t).getUTCMonth()
 const groups=[new Map(),new Map()],spent=[0,0],saved=[0,0]
 for(const row of state.log){
  if(row.voided||!row.at)continue
  const i=month(now)-month(row.at)
  if(i!==0&&i!==1)continue
  const category=row.category||'Other'
  spent[i]+=row.cost
  saved[i]+=row.saving||0
  if(row.cost)groups[i].set(category,(groups[i].get(category)||0)+row.cost)
 }
 const breakdown=Array.from(groups[0],([name,total])=>({name,total,before:groups[1].get(name)||0})).sort((a,b)=>b.total-a.total)
 const flexible=breakdown.filter(x=>['Food','Shopping','Entertainment','Subscriptions'].includes(x.name))
 const leak=flexible.find(x=>x.before&&x.total>x.before)||flexible[0]
 const spikes=breakdown.filter(x=>x.before>0&&x.total>x.before).map(x=>({...x,increase:x.total-x.before})).sort((a,b)=>b.increase-a.increase)
 const potential=Math.floor((leak?.total||0)*.2)
 const goals=state.goals||[],due=(state.reminders||[]).filter(x=>!x.paid).sort((a,b)=>a.day-b.day)
 const days=Math.max(0,state.end-day),needs=state.minimum*days
 const free=state.balance-state.bills-state.travel-state.reserve
 const daily=days?Math.max(0,Math.floor(free/days)):0
 const factors=[
 ['Essentials covered',days&&state.minimum?Math.round(40*Math.min(1,Math.max(0,free)/needs)):0,40],
 ['Reserve funded',state.reserve>0&&state.balance>=state.reserve+state.bills+state.travel?20:0,20],
 ['Bills covered',state.balance>=state.bills&&!due.some(x=>x.day<day)&&due.filter(x=>x.day<=state.end).reduce((a,x)=>a+x.cost,0)<=state.bills?20:0,20],
 ['Goal progress',goals.length?Math.round(20*goals.reduce((a,x)=>a+x.saved/x.cost,0)/goals.length):0,20]]
 return {day,month:d.toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'}),spent,saved,breakdown,spikes,leak,potential,due,goals,daily,factors,score:factors.reduce((a,x)=>a+x[1],0)}
}
function purchaseProjection(free,days,minimum,price){
 const available=free-price
 const allowance=days?Math.floor(Math.max(0,available)/days):0
 const gap=Math.max(0,minimum*days-available)
 return {available,allowance,gap,addedGap:gap-Math.max(0,minimum*days-free)}
}
if(typeof module!=='undefined')module.exports=Object.assign(moneyInsights,{purchaseProjection})
