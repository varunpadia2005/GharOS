const assert=require('node:assert/strict')
const insights=require('./insights')
const operation=require('./household')
const at=Date.UTC(2026,11,31,18,30)
const state={balance:2000,end:Math.floor(at/86400000)+10,minimum:50,reserve:500,travel:100,bills:300,log:[
 {at,cost:500,category:'Food'},{at:at-1,cost:200,category:'Food'},
 {at,cost:700,category:'Food',voided:true},{at,cost:0,saving:180,meal:true}
]}
const result=insights(state,330,at)
assert.deepEqual(result.spent,[500,200])
assert.deepEqual(result.saved,[180,0])
assert.equal(result.spikes[0].increase,300)
assert.equal(result.potential,100)
assert.equal(insights.purchaseProjection(1100,10,50,700).gap,100)
assert.throws(()=>operation(state,{}, {action:'batch',rows:[{name:'Bus',category:'Travel',cost:20},{name:'Tea',cost:-5}]},'id'))
assert.equal(state.balance,2000)
operation(state,{}, {action:'goal',name:'Laptop',cost:2000},'a')
assert.throws(()=>operation(state,{}, {action:'fund',item:'a',cost:1101}))
assert.equal(state.balance,2000)
console.log('Month boundaries, spending comparisons, savings separation and invalid expenses passed')
