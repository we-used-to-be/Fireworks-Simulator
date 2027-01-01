import test from 'node:test'
import assert from 'node:assert/strict'
import {shellProfiles} from '../src/profiles.js'
import * as density from '../src/density.js'

test('density is continuous near former 18/36/72 transitions and bounded',()=>{
 const ratio=n=>density.particleRatio(n,'willow','flower',n,1)
 for(const n of [18,36,72]){
  assert.ok(ratio(n+1)/ratio(n)>.94)
  assert.ok(ratio(n+1)<=ratio(n))
 }
 assert.equal(ratio(18),1)
 assert.ok(ratio(128)>=18/128)
 assert.equal(density.lodExposureGain(1),1)
 assert.ok(density.lodExposureGain(ratio(128))<=2.3)
})
test('shape minimum retains every digit stroke and the full heart outline before interior fill',()=>{
 for(const shape of ['digit0','digit1','digit2','digit7','heart','ring','saturn']){
  const total=shellProfiles[shape].generate().length
  const ratio=density.particleRatio(128,shape,'flower',128,1)
  const order=density.progressiveParticleOrder(total,shape,'flower')
  const selected=order.slice(0,Math.floor(total*ratio))
  assert.ok(ratio>=.5,shape)
  if(shape.startsWith('digit')){
   assert.equal(new Set(selected.map(i=>Math.floor(i/2))).size,total/2,shape+' preserves every path sample pair')
  }
  if(shape==='heart'){
   assert.equal(selected.filter(i=>i<104).length,104)
   assert.ok(selected.filter(i=>i>=104).length>=50)
  }
 }
})
test('each progressive particle order is a stable complete permutation with uniform geographical coverage',()=>{
 for(const [count,shape,part] of [[212,'willow','flower'],[279,'heart','flower'],[220,'digit7','flower'],[951,'heart','comet']]){
  const order=density.progressiveParticleOrder(count,shape,part)
  assert.equal(order.length,count)
  assert.deepEqual([...order].sort((a,b)=>a-b),Array.from({length:count},(_,i)=>i))
  assert.deepEqual(order,density.progressiveParticleOrder(count,shape,part))
  if(part==='comet')assert.equal(order[0],count-1)
  if(shape==='willow'){
   const first=order.slice(0,32).sort((a,b)=>a-b)
   assert.ok(Math.max(...first.slice(1).map((v,i)=>v-first[i]))<16)
  }
 }
})
test('new arrivals ramp pressure continuously without unbounded initial work',()=>{
 const entering=age=>density.densityWeight(age,10,1)
 assert.equal(entering(0),0)
 assert.equal(entering(.4),1)
 assert.ok(entering(.01)<.01)
 assert.ok(density.densityWeight(2,.01,1)<.01)
 assert.equal(density.densityWeight(2,5,0),0)
 assert.ok(density.particleRatio(0,'willow','flower',128,0)<.2)
 assert.equal(density.particleRatio(0,'willow','flower',18,0),1)
})
