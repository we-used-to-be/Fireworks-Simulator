import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirector,score} from '../src/director.js'
import {readScore,promptFor} from '../src/scoreJson.js'
import {insertGroup} from '../src/arrange.js'
const places=new Map([['fuji',{id:'fuji',name:'富士山河口湖'}]])
const cue={kind:'peony',x:.5,y:.3,gap:0}
const rows=n=>Array.from({length:n},(_,i)=>({...cue,x:.1+.8*i/Math.max(1,n-1)}))
test('dense shows import and edit without the former 18-shell restriction',()=>{
 const cues=rows(64)
 assert.equal(readScore(JSON.stringify({version:1,name:'密集',scene:'fuji',cues}),places).cues.length,64)
 assert.equal(score(cues).conflict,-1)
 assert.equal(score(cues).peak,64)
 assert.equal(insertGroup(rows(18),rows(18),3.07).rows.length,36)
})
test('runtime soft cap keeps timestamps, cues, and sounds aligned',()=>{
 const cues=[...rows(32),{...cue,gap:2},{...cue,gap:8}]
 const d=createDirector(1)
 d.setLiveLimit(18)
 assert.equal(d.play('score',cues),true)
 assert.equal(d.active(1).length,17,'reserve a protected bloom slot for the second wave')
 assert.equal(d.active(2.1).length,18)
 assert.ok(d.active(2.1).some(r=>r.at===2),'the second wave must remain on its authored beat')
 assert.deepEqual(d.cues(),cues)
 assert.equal(d.active(10.1).length,1)
 assert.ok(d.sounds(0,d.period).some(e=>e.key==='bloom'&&e.t>5&&e.t<7),'the second wave has an audible bloom')
 assert.equal(d.period,score(cues).period)
 d.setLiveLimit(64)
 assert.equal(d.active(2.1).length,33)
 const voices=d.sounds(0,d.period).filter(e=>e.key==='bloom')
 assert.ok(voices.length<=34)
 assert.ok(voices.some(e=>e.t>5&&e.t<7))
 assert.ok(voices.some(e=>e.t>13&&e.t<15))
 d.setLiveLimit(128)
 assert.equal(d.active(1).length,32)
})
test('AI prompt reflects user preference without rejecting other valid shows',()=>{
 const limited=promptFor(places,'fuji',60,48)
 assert.match(limited,/48 枚/)
 assert.match(limited,/不需要.*余烬/)
 const highest=promptFor(places,'fuji',60,128)
 assert.match(highest,/128 枚/)
 assert.doesNotMatch(highest,/不得超过 18 枚|当前播放档位：不限/)
})
test('large render batches have bounded smoke work and spatially distributed particle samples',async()=>{
 const {sampleIndices,particleDivisor}=await import('../src/density.js')
 assert.deepEqual(sampleIndices(4,4),[0,1,2,3])
 const indices=sampleIndices(480,18)
 assert.equal(indices.length,18)
 assert.equal(indices[0],0)
 assert.equal(indices.at(-1),479)
 assert.equal(new Set(indices).size,18)
 assert.equal(particleDivisor(18),1)
 assert.equal(particleDivisor(64),4)
 assert.equal(particleDivisor(480),32)
})
test('highest cap admits 128 of 480 authored cues and preserves colours across cap changes',()=>{
 const cues=rows(480)
 const d=createDirector(42)
 d.setLiveLimit(128);assert.equal(d.play('score',cues),true)
 const full=d.active(1)
 assert.equal(full.length,128)
 d.setLiveLimit(32)
 const reduced=d.active(1)
 assert.equal(reduced.length,32)
 for(const r of reduced){const previous=full.find(s=>s.phase===r.phase);if(previous)assert.deepEqual(r.look,previous.look)}
 assert.deepEqual(reduced[0].look,full[0].look)
 assert.deepEqual(reduced.at(-1).look,full.at(-1).look)
 assert.equal(d.cues().length,480)
})
test('an extreme simultaneous chord bounds audio voices without altering visual scheduling',()=>{
 const d=createDirector(42)
 d.setLiveLimit(128);d.play('score',rows(480))
 assert.equal(d.active(1).length,128)
 const whole=d.sounds(0,d.period)
 for(const key of ['lift','bloom']){
   const events=whole.filter(e=>e.key===key)
   assert.ok(events.length>0&&events.length<64)
   const buckets=new Map()
   for(const e of events){const k=Math.floor(e.t/.25);buckets.set(k,(buckets.get(k)??0)+1)}
   assert.ok([...buckets.values()].every(n=>n<=18))
 }
 const split=[...d.sounds(0,4),...d.sounds(4,d.period)]
 assert.deepEqual(split,whole)
})
