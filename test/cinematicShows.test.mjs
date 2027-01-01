import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {festivals} from '../src/festivals.js'
import {createDirector,score} from '../src/director.js'
import {flightTime,shellProfiles} from '../src/profiles.js'
import {readScore} from '../src/scoreJson.js'
import {availableScenes} from '../src/format.js'
import {builtInSceneIds} from '../src/sceneCatalog.js'

const visiblePlaces=new Map(builtInSceneIds.map(id=>[id,{id,name:id}]))
const acts=[['starlight','星河低语',60],['aurora','冰海极光',90],['mountain-song','山海长歌',120]]

test('three distinct cinematic shows retain exact loop lengths and serializable preview scores',()=>{
  assert.equal(new Set(festivals.map(p=>p.id)).size,festivals.length)
  for(const [id,name,period] of acts){
    const p=festivals.find(p=>p.id===id)
    assert.ok(p,id)
    assert.equal(p.name,name)
    assert.ok(availableScenes(visiblePlaces).some(s=>s.id===p.scene),p.scene)
    const expected={version:1,name,description:p.description,scene:p.scene,cues:p.cues}
    const imported=readScore(readFileSync(new URL('../编排预览/'+name+'.json',import.meta.url),'utf8'),visiblePlaces)
    assert.deepEqual(imported,expected)
    const actual=score(p.cues)
    assert.equal(Math.round(actual.period*100),period*100)
    assert.equal(actual.conflict,-1)
    assert.ok(actual.peak<=30)
    assert.ok(p.cues.every(c=>c.color&&c.gap>=0&&c.gap<=15&&shellProfiles[c.kind]))
    assert.ok(new Set(p.cues.map(c=>c.kind)).size>=15)
  }
})

test('all cinematic shows have matching audible event counts and a clean two-second loop seam',()=>{
  for(const [id] of acts){
    const p=festivals.find(p=>p.id===id)
    assert.ok(p,id)
    const {period,rows,peak}=score(p.cues),d=createDirector(123)
    d.setLiveLimit(32,0)
    assert.ok(d.play('score',p.cues))
    assert.equal(d.active(period-2+.001).length,0)
    assert.equal(d.active(period-.001).length,0)
    const first=rows[0].at+.001
    assert.deepEqual(d.active(first+period).map(r=>[r.kind,r.x,r.y]),d.active(first).map(r=>[r.kind,r.x,r.y]))
    assert.equal(Math.max(...rows.map(r=>d.active(r.at+.001).length)),peak)
    const events=d.sounds(0,2*period)
    for(const [type,count] of [['lift',p.cues.filter(c=>flightTime(c.kind)>0).length],
      ['bloom',p.cues.length],['split',p.cues.filter(c=>shellProfiles[c.kind].split).length]])
      assert.equal(events.filter(e=>e.key===type).length,count*2,id+' '+type)
  }
})

test('cinematic density tiers differ and the two larger finales have aerial and shore layers',()=>{
  const byId=id=>score(festivals.find(p=>p.id===id).cues)
  const gentle=byId('starlight'),middle=byId('aurora'),grand=byId('mountain-song')
  assert.ok(gentle.peak>=22&&gentle.peak<=25)
  assert.ok(middle.peak>=25&&middle.peak<=28&&middle.peak>gentle.peak&&middle.peak<grand.peak)
  assert.ok(grand.peak>=27&&grand.peak<=30)
  for(const s of [middle,grand]){
    const finale=s.rows.filter(r=>r.at+flightTime(r.kind)>=s.period-11)
    assert.ok(finale.some(r=>!shellProfiles[r.kind].low&&r.y<=.28))
    assert.ok(finale.some(r=>shellProfiles[r.kind].low&&r.y>=.38))
  }
  assert.ok(grand.rows.every(r=>!shellProfiles[r.kind].low?r.x>=.42:true))
})

test('each closing long-tail tableau hands off to a small late shore echo before the fully dark seam',()=>{
  for(const [id] of acts){
    const {period,rows}=score(festivals.find(p=>p.id===id).cues)
    const late=rows.filter(r=>r.at+flightTime(r.kind)>=period-8&&r.at+flightTime(r.kind)<=period-6.5)
    assert.ok(late.length>=1&&late.length<=3,id)
    assert.ok(late.every(r=>shellProfiles[r.kind].low&&(r.power??1)<=.84),id)
  }
})

test('cinematic presets use current scenes and keep their signature flowers',()=>{
  const expected=[
    ['starlight','tekapo','doublepeony'],
    ['aurora','fuji','silverrain'],
    ['mountain-song','fuji','goldwillow']
  ]
  for(const [id,scene,kind] of expected){
    const p=festivals.find(s=>s.id===id)
    assert.equal(p.scene,scene)
    assert.ok(availableScenes(visiblePlaces).some(s=>s.id===scene))
    assert.ok(p.cues.some(c=>c.kind===kind),id)
    assert.ok(shellProfiles[kind])
  }
})
