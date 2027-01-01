import test from 'node:test'
import assert from 'node:assert/strict'
import {shellProfiles,styleIds,flightTime} from '../src/profiles.js'
import {score,createDirector,cue,MAX_LIVE,decodeDraft} from '../src/director.js'
import {readScore,promptFor} from '../src/scoreJson.js'
import {timbre} from '../src/acoustics.js'

export const kinds=['goldwillow','doublepeony','silverrain']
test('new visual motifs are registered, deterministic, bounded and distinct',()=>{
  // Vectors are display trajectories only, with finite count and time.
  const old=Object.values(shellProfiles).filter(p=>!kinds.includes(p.id)).map(p=>JSON.stringify(p.generate()))
  for(const kind of kinds){
    const p=shellProfiles[kind]
    assert.ok(p,kind+' should be selectable')
    assert.ok(styleIds[kind]>styleIds.digit9,'legacy shader ids are stable')
    assert.equal(flightTime(kind),flightTime('digit2'))
    const stars=p.generate()
    assert.ok(stars.length>=100&&stars.length<=360,kind+' particle count')
    assert.deepEqual(p.generate(),stars)
    assert.ok(stars.every(s=>[...s.velocity,...s.fuel,...s.grain].every(Number.isFinite)))
    assert.ok(!old.includes(JSON.stringify(stars)))
    assert.ok(timbre[kind].every(Number.isFinite))
  }
})
test('new visual motifs use original score schema and keep the default runtime cap',()=>{
  const cues=Array.from({length:MAX_LIVE},(_,i)=>cue(.1+(i%9)*.1,.19+Math.floor(i/9)*.15,0,kinds[i%3]))
  const s=score(cues)
  assert.equal(s.peak,MAX_LIVE)
  assert.equal(s.conflict,-1)
  assert.ok(score([...cues,cue(.5,.2,0,kinds[0])],MAX_LIVE).conflict>=0)
  const d=createDirector()
  assert.ok(d.play('score',cues))
  assert.deepEqual(d.active(4).map(s=>s.kind),cues.map(s=>s.kind))
  assert.deepEqual(decodeDraft(JSON.stringify({version:1,cues})),cues)
  const places=new Map([['uyuni',{id:'uyuni',name:'Salt'}]])
  assert.deepEqual(readScore(JSON.stringify({version:1,name:'新花型',scene:'uyuni',cues}),places).cues,cues)
  for(const kind of kinds)assert.match(promptFor(places,'uyuni',60),new RegExp(kind))
})
test('natural petals expand and fall at different radii instead of preserving a planar outline',()=>{
  for(const kind of kinds){
    const stars=shellProfiles[kind].generate()
    assert.ok(stars.filter(s=>Math.abs(s.velocity[2])>2).length>stars.length*.65)
    const pos=(s,t)=>{
      const [x,y,z,k]=s.velocity,f=(1-Math.exp(-k*t))/k
      return [x*f,y*f-9.81*(t-f)/k,z*f]
    }
    assert.ok(stars.every(s=>pos(s,0).every(x=>x===0)))
    const early=stars.map(s=>pos(s,.8)),late=stars.map(s=>pos(s,2.15))
    const mean=(values,i)=>values.reduce((n,p)=>n+p[i],0)/values.length
    assert.ok(mean(late,1)<mean(early,1))
    assert.ok(late.some((p,i)=>Math.abs(p[2]-early[i][2])>15))
  }
})
test('natural trails have finite bounds and remain distinct across profiles',()=>{
  assert.ok(shellProfiles.goldwillow.tail>shellProfiles.silverrain.tail)
  assert.ok(shellProfiles.silverrain.tail>shellProfiles.doublepeony.tail)
  for(const k of kinds)assert.ok(shellProfiles[k].tail>=.04&&shellProfiles[k].tail<=1.8)
})
test('natural effect texture samples are short, soft and reproducible',async()=>{
  const {ornamentSparkSample}=await import('../src/acoustics.js')
  assert.equal(typeof ornamentSparkSample,'function')
  const outputs=[]
  for(const kind of kinds){
    const wave=ornamentSparkSample(48000,kind)
    assert.ok(wave.length>=48000*.5&&wave.length<=48000*1.5)
    const peak=wave.reduce((max,v)=>Math.max(max,Math.abs(v)),0)
    const rms=Math.sqrt(wave.reduce((sum,v)=>sum+v*v,0)/wave.length)
    assert.ok(peak>.012&&peak<.15)
    assert.ok(rms>.002&&rms<.04)
    assert.equal(wave[0],0)
    assert.ok(Math.abs(wave.at(-1))<.0001)
    assert.deepEqual(wave,ornamentSparkSample(48000,kind))
    outputs.push(wave.length)
  }
  assert.equal(new Set(outputs).size,kinds.length)
  assert.equal(ornamentSparkSample(48000,'heart'),null)
})
test('new natural shapes retain the legacy geometry path while emitting fewer GPU segments',async()=>{
  const {fireworks}=await import('../src/fire.js')
  const counts={}
  for(const kind of [...kinds,'heart','digit2','willow']){
    const mesh=fireworks({},shellProfiles[kind])
    // Each segment draws two mirrored quads, four shared vertices each.
    const {index,attributes}=mesh.flower.geometry
    counts[kind]=index.count/12
    assert.equal(attributes.position.count,counts[kind]*8)
    assert.ok(index.array.every(i=>i<attributes.position.count))
    mesh.flower.geometry.dispose();mesh.flower.material.dispose()
    mesh.comet?.geometry.dispose();mesh.comet?.material.dispose()
  }
  assert.deepEqual(counts,{goldwillow:19,doublepeony:10,silverrain:17,heart:6,digit2:6,willow:41})
})
test('v1 modules can inherit each new visual generator without changing existing IDs',async()=>{
  const {flowerSpec}=await import('../src/format.js')
  const {shapes}=await import('../src/profiles.js')
  for(const kind of kinds){
    const info=flowerSpec({id:'test-'+kind,name:'测试',shape:kind,tint:[.15,.8,1]},shapes)
    assert.equal(info.shape,kind)
    assert.deepEqual(info.tint,[.15,.8,1])
    assert.equal(info.tail,shapes[kind].tail)
  }
})
test('tiny natural thumbnails depict an opened bloom through staggered falling stages',async()=>{
  const {naturalPreviewAge}=await import('../src/profiles.js')
  assert.equal(typeof naturalPreviewAge,'function')
  for(const kind of kinds){
    const ages=[.27,.92,1.29,2.08].map(t=>naturalPreviewAge(t,kind))
    assert.ok(ages.every(age=>age>=.75&&age<=2.15))
    assert.ok(ages.at(-1)-ages[0]>.55)
    assert.ok(ages.at(-1)<Math.max(...shellProfiles[kind].generate().map(s=>s.fuel[0])))
  }
})
test('long-tail thumbnail samples more of the falling phase than the shorter peony',async()=>{
  const {naturalPreviewAge}=await import('../src/profiles.js')
  assert.ok(naturalPreviewAge(2.08,'goldwillow')>naturalPreviewAge(2.08,'doublepeony')+.4)
})
