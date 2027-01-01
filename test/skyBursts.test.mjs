import test from 'node:test'
import assert from 'node:assert/strict'
import {burnAge,SHOW} from '../src/show.js'
import {createDirector,cue,placement,score,MAX_LIVE} from '../src/director.js'
import {shellProfiles,shapes,styleIds,flightTime,riseTimes} from '../src/profiles.js'
import {currentKind,flowerSpec} from '../src/format.js'
import {fireworks} from '../src/fire.js'
import {timbre,ornamentSparkSample} from '../src/acoustics.js'
import {readScore,promptFor} from '../src/scoreJson.js'
import {automatic} from '../src/automatic.js'

const kinds=['jellyrise','supernova']
test('the calm opening includes both effects with room for each one to open',()=>{
  const opening=automatic().rows.filter(row=>row.at<45&&kinds.includes(row.kind))
  assert.deepEqual(opening.map(row=>row.kind),kinds)
  assert.ok(opening[1].at+flightTime('supernova')-opening[0].at>6)
})
test('the new shells append stable styles without taking the retired jellyfish ID',()=>{
  assert.equal(currentKind('jellyfish'),'silverrain')
  const places=new Map([['uyuni',{name:'盐沼',id:'uyuni'}]])
  const cues=kinds.map(kind=>({...cue(.5,.3,1,kind),color:'#55acff',power:1.3,trail:1.5}))
  assert.deepEqual(readScore(JSON.stringify({version:1,cues}),places).cues,cues)
  for(const [i,kind] of kinds.entries()){
    assert.equal(styleIds[kind],styleIds.silverrain+1+i)
    assert.equal(flowerSpec({id:'alias',name:'自定义',shape:kind},shapes).shape,kind)
    assert.ok(promptFor(places,'uyuni',60).includes(kind))
    assert.ok(timbre[kind].every(Number.isFinite))
    const sizzle=ornamentSparkSample(48000,kind)
    assert.ok(sizzle.every(v=>Number.isFinite(v)&&Math.abs(v)<.5))
  }
  const salvo=Array.from({length:MAX_LIVE},(_,i)=>cue(.5,.3,0,kinds[i%2]))
  assert.equal(score(salvo).conflict,-1)
  assert.equal(score([...salvo,salvo[0]],MAX_LIVE).conflict,MAX_LIVE)
})

test('one water launch releases thirteen separately ascending miniature blooms',()=>{
  const p=shellProfiles.jellyrise,stars=p.generate()
  assert.equal(flightTime(p.id),0)
  const heads=stars.filter(s=>s.fuel[3]===2)
  assert.equal(heads.length,13)
  assert.deepEqual(heads.map(s=>s.fuel[1]),riseTimes.map(burnAge))
  assert.ok(new Set(heads.map(h=>h.velocity[0])).size>10)
  for(const head of heads){
    const group=stars.filter(s=>s.fuel[1]===head.fuel[1])
    assert.equal(group.length,40)
    assert.ok(group.every(s=>s.velocity.every((v,i)=>v===head.velocity[i])))
    const [,speed,,k]=head.velocity
    const height=t=>{
      const f=(1-Math.exp(-k*t))/k
      return speed*f-SHOW.gravity*(t-f)/k
    }
    assert.ok(height(.25)<height(.8)&&height(.8)<height(1.6)&&height(1.6)>40)
  }
  const low=placement(cue(.5,.45,0,p.id),16/9),high=placement(cue(.5,.19,0,p.id),16/9)
  assert.equal(low.height,high.height)
  assert.ok(high.scale>low.scale*1.4)
  const {flower,secondary,comet}=fireworks({},p)
  assert.equal(comet,null)
  assert.equal(flower.geometry.instanceCount,13*8)
  assert.equal(secondary.geometry.instanceCount,13*32)
  assert.equal(secondary.geometry.index.count,4*2*6)
  for(const mesh of [flower,secondary]){mesh.geometry.dispose();mesh.material.dispose()}
  const d=createDirector(7)
  d.play('score',[cue(.5,.3,0,p.id)])
  const events=d.sounds(0,8)
  assert.equal(events.length,heads.length)
  for(const [i,e] of events.entries())assert.ok(Math.abs(e.t-events[0].t-riseTimes[i])<1e-8)
  assert.deepEqual([...d.sounds(0,2.17),...d.sounds(2.17,8)],events)
})

test('streaming a mixed chord keeps the same gain on late rises as offline playback',()=>{
  const d=createDirector(30)
  d.play('score',[cue(.5,.33,0,'supernova'),cue(.5,.29,3.07,'jellyrise')])
  const events=d.sounds(0,10)
  assert.ok(events.filter(e=>e.kind==='jellyrise').every(e=>e.group===2))
  const streamed=Array.from({length:100},(_,i)=>d.sounds(i/10,(i+1)/10)).flat()
  assert.deepEqual(streamed,events)
})

test('the dense secondary burst starts at the moving tips of 64 carriers at the audible split time',()=>{
  const profile=shellProfiles.supernova
  const stars=profile.generate(),parents=stars.filter(s=>!s.origin),points=stars.filter(s=>s.origin)
  assert.equal(parents.length,64)
  assert.equal(points.length,1536)
  for(const [i,p] of parents.entries()){
    const [x,y,z,k]=p.velocity
    const children=points.slice(24*i,24*(i+1))
    const t=children[0].fuel[1],f=(1-Math.exp(-k*t))/k
    assert.ok(t>=burnAge(profile.split)&&t<burnAge(profile.split+.12))
    const origin=[x*f,y*f-SHOW.gravity*(t-f)/k,z*f]
    for(const child of children){
      assert.deepEqual(child.origin,origin)
      assert.equal(child.fuel[1],t)
    }
    assert.ok(new Set(children.map(s=>s.velocity[0])).size===24)
  }
  assert.ok(points.filter(s=>Math.hypot(...s.origin)>48).length>1000)
  const {flower,comet,secondary}=fireworks({},profile)
  assert.equal(flower.geometry.instanceCount,64)
  assert.equal(secondary.geometry.instanceCount,1536)
  assert.ok(secondary.geometry.index.count<=24)
  for(const mesh of [flower,comet,secondary]){mesh.geometry.dispose();mesh.material.dispose()}
  const d=createDirector(5)
  d.play('score',[cue(.5,.3,0,profile.id)])
  const [,first,second]=d.sounds(0,8)
  assert.ok(Math.abs(second.t-first.t-1.34)<1e-6)
  const expanded=d.active(5.7)
  d.active(d.period+5.7)
  assert.deepEqual(d.active(5.7),expanded)
})
