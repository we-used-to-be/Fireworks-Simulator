import test from 'node:test'
import assert from 'node:assert/strict'
import {flightTime,shellProfiles} from '../src/profiles.js'
import {automatic} from '../src/automatic.js'
import {adaptive,renderSize} from '../src/adaptive.js'
import {MAX_LIVE,burnAge,createDirector,score,cue,decodeDraft} from '../src/director.js'
test('all reproducible shapes finish within the lifetime of their slot',()=>{
  for(const p of Object.values(shellProfiles)){
    const stars=p.generate()
    assert.deepEqual(p.generate(),stars)
    assert.ok(stars.length>=100)
    for(const {velocity,fuel,grain} of stars){
      assert.ok([...velocity,...fuel,...grain].every(Number.isFinite))
      assert.ok(fuel[0]+fuel[1]<burnAge(p.slot-flightTime(p.id)))
    }
  }
})
test('a long first tail determines the end even with a later short peony',()=>{
  const long=cue(.4,.3,0,'willow'),short=cue(.6,.3,0,'peony')
  assert.equal(score([long,{...short,gap:.5}]).period,13)
  const fan=[...Array(MAX_LIVE-1).fill(long),short,{...short,gap:7}]
  assert.equal(score(fan).conflict,-1)
  const d=createDirector()
  assert.equal(d.play('score',fan),true)
  assert.deepEqual(d.active(7).map(x=>x.kind),[...Array(MAX_LIVE-1).fill('willow'),'peony'])
  assert.equal(d.add(short,6.999),'full')
  assert.equal(d.add(short,11),'reserved')
  assert.deepEqual(decodeDraft(JSON.stringify({version:1,cues:fan})),fan)
})
test('ten minute programmes fit all slots and leave quiet intervals',()=>{
  for(const tempo of ['calm','quiet']){
    const plan=automatic(tempo)
    assert.deepEqual(plan,automatic(tempo))
    const d=createDirector()
    d.tempo(tempo)
    const starts=plan.rows.map(r=>r.at)
    const events=d.sounds(0,600)
    assert.equal(events.filter(e=>e.key==='bloom').length,starts.length)
    assert.equal(events.filter(e=>e.key==='lift').length,plan.rows.filter(r=>flightTime(r.kind)>0).length)
    for(let i=0;i<1200;i+=.1)assert.ok(d.active(i).length<=(tempo==='calm'?8:4))
    if(tempo==='calm'){
      const finale=d.active(579)
      assert.equal(finale.length,8)
      assert.ok(finale.every(r=>Math.abs(r.age-.93)<1e-6))
      d.surface('river',579)
      assert.deepEqual(d.active(579),finale)
    }
    for(let i=0;i<=510;i++){
      const times=[i,...starts.filter(t=>t>i&&t<i+90),i+90]
      assert.ok(times.some((t,j)=>j&&t-times[j-1]>=10))
    }
  }
})
test('automatic quality reduces pixel budget and recovers without changing the clock',()=>{
  const a=adaptive()
  for(let i=0;i<800;i++)a.tick(i/30)
  assert.equal(a.level,2)
  assert.equal(a.fps,30)
  for(let i=0;i<3600;i++)a.tick(27+i/60)
  assert.equal(a.level,0)
  assert.equal(a.fps,60)
  a.set('eco');assert.equal(a.fps,30)
})
test('fixed supersampling respects device limits without automatic reductions',()=>{
  for(const [mode,w,h] of [['high',2880,1620],['ultra',3840,2160]]){
    const a=adaptive()
    a.set(mode)
    for(let i=0;i<600;i++)assert.equal(a.tick(i/15),false)
    assert.deepEqual(renderSize(1920,1080,a.level,8192),{w,h,detail:true})
  }
  assert.deepEqual(renderSize(3840,2160,'ultra',8192),{w:5120,h:2880,detail:true})
  assert.equal(renderSize(3840,2160,'ultra',4096).w,4096)
  assert.equal(renderSize(3840,2160,0,8192).w,1920)
})
test('looks vary by shot and loop, stay stable through redraws and fade before expiry',()=>{
  const d=createDirector(277)
  for(const {id,slot} of Object.values(shellProfiles)){
    const rows=Array(MAX_LIVE).fill(cue(.5,.3,0,id))
    d.play('score',rows)
    const looks=t=>d.active(t).map(r=>r.look)
    const start=looks(0),period=score(rows).period
    d.sounds(0,period*3)
    assert.deepEqual(looks(4),start)
    assert.notDeepEqual(looks(period),start)
    assert.deepEqual(looks(0),start)
    const all=[...start,...looks(period)]
    assert.equal(new Set(all.map(r=>JSON.stringify(r.palette))).size,id==='heart'?7:4)
    assert.equal(new Set(all.map(r=>r.smoke[1])).size,3)
    assert.equal(new Set(all.map(r=>r.smoke[3])).size,3)
    assert.ok(all.every(r=>r.smoke[3]>0&&r.smoke[3]<slot-flightTime(id)))
    d.play('free')
    for(const c of rows)d.add(c,0)
    assert.equal(new Set(looks(1).map(r=>r.smoke[0])).size,MAX_LIVE)
    assert.deepEqual(looks(1),looks(4))
  }
})
test('changing scenery leaves airborne positions and authored shots intact',()=>{
  const d=createDirector()
  d.tempo('calm')
  const start=d.active(5)
  d.surface('lake',5)
  assert.deepEqual(d.active(5),start)
  assert.ok(d.active(24).every(r=>r.x>.45))
  d.play('score',[cue(.2,.23,0,'peony')])
  d.surface('river',.1)
  assert.equal(d.active(1)[0].x,.2)
})
