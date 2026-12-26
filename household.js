/* Shared operations for the browser-only household and signed-in homes.
   Signed-in requests always run again against the server's current state. */
function householdOperation(state, actor, op, id) {
  function requireValue(ok, message) {
    if (!ok) throw Object.assign(new Error(message), {status:400})
  }
  const validText=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
  const validAmount=value=>Number.isSafeInteger(value)&&value>=0&&value<=1000000000
  const list=state.shopping??=[]
  if(op.action==='correct'){
    const row=state.log.find(x=>x.id===op.item)
    requireValue(row && !row.meal && !row.voided && (row.cost>0||row.kind==='expense'),'Choose an editable expense.')
    requireValue(actor.role==='Owner'||row.byId===actor.id,'Only the author or owner can change this expense.')
    requireValue(op.voided===true||validAmount(op.cost)&&validText(op.name,1500),'Enter a description and a nonnegative whole rupee amount.')
    const next=op.voided?0:op.cost
    state.balance+=row.cost-next
    row.previous={name:row.name,cost:row.cost}
    row.cost=next
    row.quick=false
    if(op.voided)row.voided=true
    else row.name=op.name.trim()
    row.changedBy=actor.name
    return
  }
  if(op.action==='plan'){
    requireValue(validText(op.name,100)&&validText(op.quantity,60)&&validAmount(op.cost),'Check the item, quantity and price.')
    requireValue(list.length<200,'Finish some purchases before adding more items.')
    requireValue(!list.some(x=>x.name.toLowerCase()===op.name.trim().toLowerCase()),'Already on the shopping list.')
    list.push({id,name:op.name.trim(),q:op.quantity.trim(),cost:op.cost,by:actor.name})
    return
  }
  const index=list.findIndex(x=>x.id===op.item)
  requireValue(index>=0,'Item no longer on the list.')
  const item=list[index]
  if(op.action==='buy'){
    requireValue(validAmount(op.cost)&&validText(op.category,40),'Check the amount paid.')
    if(op.stock===true){
      requireValue(state.stock.length<2000,'Pantry is full.')
      state.stock.push({name:item.name,q:item.q,end:null})
    }
    state.balance-=op.cost
    state.log.unshift({id,kind:'expense',name:item.name+' · '+item.q,category:op.category,by:actor.name,byId:actor.id,cost:op.cost,date:new Date().toLocaleDateString('en-IN'),at:Date.now()})
  }else requireValue(op.action==='unplan','Unknown shopping action.')
  list.splice(index,1)
}
if(typeof module!=='undefined')module.exports=householdOperation
