import test from 'node:test'
import assert from 'node:assert/strict'
import {shellProfiles,shapes,styleIds,flightTime,lifetime,naturalPreviewAge} from '../src/profiles.js'
import {fireworks} from '../src/fire.js'
import {readScore,promptFor} from '../src/scoreJson.js'
import {createDirector,cue,score,placement,selectScoreRows,scheduledAlive,scheduledFade} from '../src/director.js'
import {progressiveParticleOrder,particleRatio} from '../src/density.js'
import {burnAge,SHOW} from '../src/show.js'
import {timbre,ornamentSparkSample} from '../src/acoustics.js'

const kind='goldcluster', places=new Map([['uyuni',{id:'uyuni',name:'盐沼'}]])
function groups(stars){const map=new Map();for(const s of stars){if(s.origin)(map.get(s.origin.join(',')+'|'+s.fuel[1])??(map.set(s.origin.join(',')+'|'+s.fuel[1],[]),map.get(s.origin.join(',')+'|'+s.fuel[1]))).push(s)}return [...map.values()]}
test('golden micro-crowns are a selectable independent visual profile with stable earlier styles',()=>{
 const p=shellProfiles[kind]
 assert.ok(p,'new golden cluster flower is not registered')
 assert.equal(p.name,'金色裂星簇')
 assert.equal(styleIds[kind],styleIds.supernova+1)
 assert.equal(flightTime(kind),flightTime('peony'))
 assert.equal(lifetime(kind),10.5)
 assert.equal(p.split,1.14)
 const custom={kind,x:.5,y:.22,gap:0,color:'#ffe9a2',power:1.45,trail:1.5}
 assert.deepEqual(readScore(JSON.stringify({version:1,name:'金簇测试',scene:'uyuni',cues:[custom]}),places).cues,[custom])
 const prompt=promptFor(places,'uyuni',60)
 assert.match(prompt,/goldcluster/)
 assert.match(prompt,/金色裂星簇/)
 assert.ok(naturalPreviewAge(2.08,kind)>2)
})
test('32 sparse three dimensional clusters expand in place with varied local petals not a dense secondary sphere',()=>{
 const p=shellProfiles[kind]
 assert.ok(p)
 const stars=p.generate()
 assert.deepEqual(stars,p.generate())
 const carriers=stars.filter(s=>!s.origin),children=stars.filter(s=>s.origin)
 assert.equal(carriers.length,32)
 assert.equal(children.length,384)
 assert.ok(stars.every(s=>[...s.velocity,...s.fuel,...s.grain,...(s.origin??[])].every(Number.isFinite)))
 const clusters=groups(stars)
 assert.equal(clusters.length,32)
 for(const [i,cluster] of clusters.entries()){
   assert.equal(cluster.length,12)
   const carrier=carriers[i],lag=cluster[0].fuel[1],k=carrier.velocity[3],f=(1-Math.exp(-k*lag))/k
   const [vx,vy,vz]=carrier.velocity
   assert.ok(lag>=burnAge(p.split)&&lag<=burnAge(p.split+.24))
   assert.deepEqual(cluster[0].origin,[vx*f,vy*f-SHOW.gravity*(lag-f)/k,vz*f])
   assert.ok(cluster.every(s=>s.grain[3]===cluster[0].grain[3]),'one coherent pulse seed per small flower')
   assert.ok(cluster.every(s=>Math.hypot(...s.velocity.slice(0,3))<35))
 }
 assert.ok(children.filter(s=>Math.hypot(...s.origin)>45).length>children.length*.7)
 assert.ok(new Set(clusters.map(g=>g[0].fuel[1])).size>24)
 assert.ok(new Set(clusters.map(g=>g[0].grain[3])).size>24)
 assert.notDeepEqual(stars,shellProfiles.mille.generate())
 assert.notDeepEqual(stars,shellProfiles.supernova.generate())
})
test('compact secondary GPU geometry and fair progressive LOD retain all 32 clusters at 32-shell pressure',()=>{
 const p=shellProfiles[kind];assert.ok(p)
 const {flower,comet,secondary}=fireworks({},p)
 try{
  assert.ok(comet)
  assert.equal(flower.geometry.instanceCount,32)
  assert.equal(secondary.geometry.instanceCount,384)
  assert.equal(secondary.geometry.index.count,36)
  assert.ok(flower.geometry.index.count<=12*7)
  const order=progressiveParticleOrder(384,kind,'secondary')
  assert.equal(new Set(order).size,384)
  for(const n of [18,32,64]){
   const count=Math.ceil(384*particleRatio(n,kind,'secondary',n,3))
   const represented=new Map()
   for(const id of order.slice(0,count))represented.set(Math.floor(id/12),(represented.get(Math.floor(id/12))??0)+1)
   assert.equal(represented.size,32)
   if(n===32)assert.ok(Math.min(...represented.values())>=6)
  }
 }finally{for(const mesh of [flower,comet,secondary]){mesh.geometry.dispose();mesh.material.dispose()}}
})
test('all scores have bounded occupancy and protected bloom cores, with deterministic split-event timing',()=>{
 const p=shellProfiles[kind];assert.ok(p)
 const cues=Array.from({length:30},(_,i)=>cue(.1+(i%5)*.18,.27,i%5===0&&i>0?2:0,kind))
 const {rows,period}=score(cues)
 assert.equal(period,22.5)
 for(const cap of [18,32]){
  const selected=selectScoreRows(rows,cap)
  assert.equal(selected.length,cues.length)
  for(const r of selected){
   const t=r.at+flightTime(kind)+p.split+.48
   assert.ok(scheduledAlive(r,t)&&scheduledFade(r,t)>.9)
  }
  for(const t of rows.map(r=>r.at))assert.ok(selected.filter(r=>scheduledAlive(r,t)).length<=cap)
 }
 const d=createDirector(21)
 assert.ok(d.play('score',[cue(.5,.28,0,kind)]))
 const events=d.sounds(0,10)
 assert.deepEqual(events.map(e=>e.key),['lift','bloom','split'])
 assert.ok(Math.abs(events[2].t-events[1].t-p.split)<1e-6)
 assert.deepEqual([...d.sounds(0,4),...d.sounds(4,10)],events)
})
test('new effect uses modest deterministic non-musical sparkle texture and bounded sound parameters',()=>{
 assert.ok(timbre[kind]?.every(Number.isFinite))
 const wave=ornamentSparkSample(48000,kind)
 assert.ok(wave&&wave.length>=48000*.5&&wave.length<=48000*1.5)
 assert.ok(wave.every(v=>Number.isFinite(v)&&Math.abs(v)<.15))
 assert.equal(wave[0],0)
 assert.ok(Math.abs(wave.at(-1))<.0001)
 assert.deepEqual(wave,ornamentSparkSample(48000,kind))
})

test('large cluster crowns remain inside the common viewport at authored high power',()=>{
 const stars=shellProfiles[kind].generate()
 // CPU projection of representative open child heads: match the shader's
 // trajectory, rotation and perspective. No assumptions about GPU pixels.
 function offscreen(row,aspect){
   const p=placement(row,aspect),focus=SHOW.focal*Math.min(1,aspect/1.03)
   let outside=0,count=0
   for(let i=0;i<16;i++){
     const phase=i*Math.PI/8,c=Math.cos(phase),s=Math.sin(phase)
     for(const t of [1.4,1.6,2,2.5,3])for(const star of stars){
       const age=burnAge(t)-star.fuel[1]
       if(age<0||age>star.fuel[0])continue
       const [vx,vy,vz,k]=star.velocity,f=(1-Math.exp(-k*age))/k,o=star.origin??[0,0,0]
       const dx=o[0]+vx*f,dz=o[2]+vz*f
       const px=p.east+(dx*c-dz*s)*p.scale,py=p.height+(o[1]+vy*f-SHOW.gravity*(age-f)/k)*p.scale,pz=SHOW.range+(dx*s+dz*c)*p.scale
       const x=.5+focus*px/pz/aspect,y=1-SHOW.horizon-focus*(py-SHOW.eye)/pz
       outside+=Number(x<0||x>1||y<0||y>1)
       count++
     }
   }
   return outside/count
 }
 const normal={kind,x:.5,y:.26,power:1.2}
 assert.equal(offscreen(normal,16/9),0,'ordinary centered crown must be complete')
 assert.ok(placement(normal,16/9).scale>=.60,'do not solve clipping by shrinking the crown excessively')
 for(const aspect of [16/9,9/16])for(const x of [.09,.91])for(const y of [.16,.26]){
   assert.ok(offscreen({kind,x,y,power:1.45},aspect)<.025,'extreme edge may crop at most a few isolated tips')
 }
})

test('goldcluster petals travel far enough from their local core to form visible radiating rays',()=>{
 const clusters=groups(shellProfiles[kind].generate())
 const speeds=clusters.flatMap(cluster=>{
  const core=cluster.find(s=>s.fuel[3]===2)
  assert.ok(core)
  return cluster.filter(s=>s.fuel[3]===1).map(p=>Math.hypot(...p.velocity.slice(0,3).map((v,i)=>v-core.velocity[i])))
 })
 const mean=speeds.reduce((s,v)=>s+v,0)/speeds.length
 assert.ok(mean>=13&&mean<=18,`mean relative petal speed ${mean}, expected visibly open but distinct bouquets`)
})
