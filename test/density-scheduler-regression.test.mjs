import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirector,score,selectScoreRows} from '../src/director.js'
const shot=(kind='willow',gap=0,x=.5)=>({kind,gap,x,y:.3})
const year=(gap=5)=>['digit2','digit0','digit2','digit7'].map((kind,i)=>shot(kind,i?0:gap,.23+i*.18))
const wave=(n,kind='willow',gap=0)=>Array.from({length:n},(_,i)=>shot(kind,i?0:gap,.12+.76*i/Math.max(1,n-1)))
const kinds=rows=>rows.map(r=>r.kind)
test('each capacity retains a later complete 2027 group without delaying its launch',()=>{
 for(const n of [18,32,48,64,128]){
   const cues=[...wave(n),...year()]
   const d=createDirector(7);d.setLiveLimit(n);d.play('score',cues)
   const rows=selectScoreRows(score(cues).rows,n)
   assert.equal(rows.filter(r=>r.kind.startsWith('digit')).length,4)
   assert.deepEqual(kinds(d.active(5.1).filter(r=>r.kind.startsWith('digit'))),['digit2','digit0','digit2','digit7'])
   assert.deepEqual(kinds(d.active(8.2).filter(r=>r.kind.startsWith('digit'))),['digit2','digit0','digit2','digit7'])
   for(const t of [0,4.5,4.8,4.99,5,5.1,8.2,10,13])assert.ok(d.active(t).length<=n)
   const fading=d.active(4.8).filter(r=>r.fade<1)
   assert.ok(fading.length>=4)
   assert.ok(fading.every(r=>r.fade>0))
   assert.deepEqual(d.cues(),cues)
   const a=d.active(8.2);d.active(0);assert.deepEqual(d.active(8.2),a)
   const voices=d.sounds(0,d.period)
   assert.equal(voices.filter(e=>e.key==='bloom'&&e.kind.startsWith('digit')).length,4)
 }
})
test('a same-time dense chord retains a complete special shape group, never a lone partial digit',()=>{
 for(const n of [18,128]){
   const cues=[...wave(n-1),...year(0)]
   const d=createDirector(7);d.setLiveLimit(n);d.play('score',cues)
   assert.deepEqual(kinds(d.active(4).filter(r=>r.kind.startsWith('digit'))),['digit2','digit0','digit2','digit7'])
   assert.equal(d.active(4).length,n)
 }
 // An impossibly large contiguous digit group is intentionally not rendered piecemeal.
 const d=createDirector(7);d.setLiveLimit(18);d.play('score',[...wave(2),...Array.from({length:19},()=>shot('digit2'))])
 assert.equal(d.active(4).filter(r=>r.kind.startsWith('digit')).length,0)
})
test('switching capacity retains still-fitting manual shells rather than clearing all',()=>{
 const d=createDirector(7);d.play('free');d.setLiveLimit(32)
 assert.equal(d.add(shot(),0),'ok')
 const one=d.active(1)
 d.setLiveLimit(18,1);assert.deepEqual(d.active(1),one)
 for(let i=0;i<17;i++)assert.equal(d.add(shot(),1),'ok')
 d.setLiveLimit(64,1)
 for(let i=0;i<30;i++)assert.equal(d.add(shot(),1),'ok')
 d.setLiveLimit(32,1);assert.equal(d.active(1).length,32)
 assert.ok(d.active(4).length<=32)
})
test('cap change rechecks already launched manual and newly admitted authored rows',()=>{
 const cues=wave(128).map((r,i)=>({...r,kind:Math.round(i*31/127)*127/31===i?'peony':'willow'}))
 // Reproduce the exact previous 32-slot spatial sample.
 const chosen=new Set(selectScoreRows(score(cues).rows,32).map(r=>Math.round(r.phase/2.39996)-1))
 const mixed=[...cues.map((r,i)=>({...r,kind:chosen.has(i)?'peony':'willow'})),shot('peony',15)]
 const d=createDirector(7);d.setLiveLimit(32);d.play('score',mixed)
 assert.equal(d.active(8).length,0)
 for(let i=0;i<31;i++)assert.equal(d.add(shot(),8),'ok')
 d.setLiveLimit(48,8)
 assert.ok(d.active(8).length<=48)
 assert.ok(d.active(8).some(r=>!r.planned),'keep manual while there is room')
 d.setLiveLimit(64,8)
 assert.ok(d.active(8).length<=64)
})
test('near-time bursts cannot bypass the sound budget and streamed queries match',()=>{
 const d=createDirector(7);d.setLiveLimit(128)
 const cues=[...wave(64,'chrysanthemum'),...wave(64,'chrysanthemum',.01)]
 d.play('score',cues)
 const voices=d.sounds(0,d.period)
 assert.ok(voices.filter(e=>e.key==='bloom').length<=36)
 assert.ok(voices.filter(e=>e.key==='bloom').length>0)
 const streamed=Array.from({length:Math.ceil(d.period*10)},(_,i)=>d.sounds(i/10,Math.min(d.period,(i+1)/10))).flat()
 assert.deepEqual(streamed,voices)
})
test('a close second salvo keeps both waves instead of cutting every ascending shell',()=>{
 const d=createDirector(3);d.setLiveLimit(32)
 d.play('score',[...wave(32),...wave(32,'peony',1)])
 const rows=d.active(4.2)
 assert.equal(rows.length,32)
 assert.ok(rows.some(r=>r.at===0));assert.ok(rows.some(r=>r.at===1))
})
test('randomized authored cue sequences respect each hard cap and preserve complete selected groups',()=>{
 let seed=8192
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32
 for(const n of [18,32,48,64,128])for(let k=0;k<9;k++){
   const cues=[]
   for(let i=0;i<8;i++){
     const gap=i?Math.floor(rnd()*500)/100:0
     cues.push(...wave(1+Math.floor(rnd()*55),i%2?'willow':'peony',gap))
     if(i%3===0)cues.push(...year(Math.floor(rnd()*100)/100))
   }
   const d=createDirector(5);d.setLiveLimit(n);d.play('score',cues)
   const authored=score(cues).rows,plan=selectScoreRows(authored,n)
   const times=new Set([...authored.map(r=>r.at),...plan.map(r=>r.at+.01),...plan.filter(r=>r.retireAt!==undefined).map(r=>r.retireAt)])
   for(const t of times)assert.ok(d.active(t).length<=n,'max '+n+' at '+t)
   for(const row of plan){
     const original=authored.find(r=>r.phase===row.phase)
     assert.equal(row.at,original.at)
   }
   for(const t of new Set(authored.filter(r=>r.kind.startsWith('digit')).map(r=>r.at))){
     const count=plan.filter(r=>r.at===t&&r.kind.startsWith('digit')).length
     const total=authored.filter(r=>r.at===t&&r.kind.startsWith('digit')).length
     assert.ok(count===0||count===total)
   }
 }
})
test('six 0.13-second waves under cap 18 each retain a real visible bloom, not only a lift',()=>{
 const cues=Array.from({length:6},(_,i)=>wave(18,'chrysanthemum',i?.13:0)).flat()
 const d=createDirector(99);d.setLiveLimit(18);d.play('score',cues)
 for(let i=0;i<6;i++){
   const at=i*.13
   const blooming=d.active(at+3.07+.8).filter(r=>Math.abs(r.at-at)<1e-6)
   assert.ok(blooming.length>0,'wave '+i+' should reach bloom')
   assert.ok(blooming.every(r=>(r.fade??1)>.99),'wave '+i+' should remain visibly open')
 }
})
test('same-time digits form an intact group even if ordinary fireworks are interspersed',()=>{
 const cues=[...wave(17),shot('digit2'),shot('peony'),shot('digit0'),shot('willow'),shot('digit2'),shot('digit7')]
 const d=createDirector(7);d.setLiveLimit(18);d.play('score',cues)
 assert.deepEqual(kinds(d.active(4).filter(r=>r.kind.startsWith('digit'))),['digit2','digit0','digit2','digit7'])
 const impossible=Array.from({length:19},()=>[shot('digit2'),shot('peony')]).flat()
 d.play('score',impossible)
 assert.equal(d.active(4).filter(r=>r.kind.startsWith('digit')).length,0)
})
