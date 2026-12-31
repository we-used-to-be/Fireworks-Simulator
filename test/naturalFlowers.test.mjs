import test from 'node:test'
import assert from 'node:assert/strict'
import {shellProfiles,styleIds,flightTime} from '../src/profiles.js'
import {currentKind,flowerSpec,parsePack} from '../src/format.js'
import {shapes} from '../src/profiles.js'
import {decodeDraft,score,createDirector,cue,MAX_LIVE} from '../src/director.js'
import {readScore,promptFor} from '../src/scoreJson.js'
const ids=['goldwillow','doublepeony','silverrain']
const old=['lotus','vortex','jellyfish']
const names=['金色锦柳','环形双层牡丹','银色闪烁星雨']
const places=new Map([['uyuni',{id:'uyuni',name:'盐沼'}]])
test('three natural aerial shapes replace the silhouette catalog while retaining scheduling slots',()=>{
  for(let i=0;i<ids.length;i++){
    const p=shellProfiles[ids[i]]
    assert.ok(p)
    assert.equal(p.name,names[i])
    assert.equal(p.slot,[8.5,8.5,10][i])
    assert.equal(flightTime(ids[i]),flightTime('digit2'))
    assert.equal(styleIds[ids[i]],styleIds.digit9+1+i)
    assert.ok(!Object.hasOwn(shellProfiles,old[i]))
    const stars=p.generate()
    assert.ok(stars.length>=100&&stars.length<=360)
    assert.ok(stars.every(s=>[...s.velocity,...s.fuel,...s.grain].every(Number.isFinite)))
    assert.deepEqual(p.generate(),stars)
    assert.ok(stars.filter(s=>Math.abs(s.velocity[2])>1).length>=stars.length*.65,'not a planar logo')
  }
  const p=promptFor(places,'uyuni',60)
  for(const name of names)assert.ok(p.includes(name))
  for(const kind of old)assert.ok(!p.includes(kind))
})
test('previous v1 cue IDs and inherited shapes migrate explicitly; timing and style remain intact',()=>{
  const cues=old.map((kind,i)=>({...cue(.3+i*.2,.22,0,kind),color:'#abc123',trail:1.2,power:.9}))
  const next=cues.map((c,i)=>({...c,kind:ids[i]}))
  assert.deepEqual(old.map(currentKind),ids)
  assert.deepEqual(decodeDraft(JSON.stringify({version:1,cues})),next)
  assert.deepEqual(readScore(JSON.stringify({version:1,name:'迁移',scene:'uyuni',cues}),places).cues,next)
  assert.equal(score(next).peak,3)
  assert.equal(score(next).period,12)
  for(const [i,shape] of old.entries()){
    assert.equal(flowerSpec({id:'custom-'+i,name:'旧自定义',shape},shapes).shape,ids[i])
    assert.throws(()=>parsePack({version:1,credit:'测试',flowers:[{id:shape,name:'冲突',shape:'peony'}]},{shapes,profiles:shellProfiles,places,programs:new Map()}), /ID 已存在/)
  }
})
test('double peony has two true, distinct radial layers; willow and rain have natural lifespan variation',()=>{
  const two=shellProfiles.doublepeony.generate(),rad=s=>Math.hypot(...s.velocity.slice(0,3))
  const outer=two.filter(s=>s.fuel[3]===0),inner=two.filter(s=>s.fuel[3]===1)
  assert.ok(outer.length>=140&&inner.length>=70)
  assert.ok(Math.min(...outer.map(rad))>Math.max(...inner.map(rad))*1.2)
  for(const kind of ['goldwillow','silverrain']){
    const stars=shellProfiles[kind].generate()
    assert.ok(new Set(stars.map(s=>s.fuel[0])).size>=100)
    assert.ok(Math.max(...stars.map(s=>s.fuel[1]))>.12)
    assert.ok(Math.max(...stars.map(s=>s.fuel[0]))-Math.min(...stars.map(s=>s.fuel[0]))>.7)
  }
})
