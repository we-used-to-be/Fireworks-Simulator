import test from 'node:test'
import assert from 'node:assert/strict'
import {createDirector,decodeDraft} from '../src/director.js'
import {shellProfiles,shapes} from '../src/profiles.js'
import {timbre} from '../src/acoustics.js'
import {SHOW} from '../src/show.js'
import {makeTake,pattern} from '../src/gestures.js'
import {readScore} from '../src/scoreJson.js'
test('quiet launches, immediate ground blooms and timed secondary reports',()=>{
  const d=createDirector(5)
  for(const [kind,p] of Object.entries(shapes)){
    d.play('free')
    d.add({kind,x:.5,y:.3},0)
    const [shot]=d.active(0)
    const events=d.sounds(0,7)
    const ground=kind==='jellyrise'?['bloom',...Array(12).fill('rise')]:['bloom']
    assert.deepEqual(events.map(e=>e.key),p.low?ground:p.split?['lift','bloom','split']:['lift','bloom'])
    if(p.low){
      assert.equal(shot.age,0)
      assert.ok(events[0].t<.7)
    }else{
      assert.ok(events[0].t>.6&&events[0].t<.9)
      assert.ok(events[1].t>3.07)
      assert.equal(shot.age,-(SHOW.burst-SHOW.lift))
      if(p.split)assert.ok(Math.abs(events[2].t-events[1].t-p.split)<1e-6)
    }
  }
  d.play('score',[{kind:'ring',x:.3,y:.31,gap:0},{kind:'fan',x:.5,y:.3,gap:3.07}])
  assert.deepEqual(d.sounds(0,7).map(e=>[e.key,e.group]),[['lift',1],['bloom',2],['bloom',2]])
})
test('old twinkle files stay readable while saturn, heart and longer peonies use the live catalog',()=>{
  const cues=[{x:.5,y:.3,gap:0,kind:'twinkle'}]
  const raw=JSON.stringify({version:1,cues})
  assert.equal(decodeDraft(raw)[0].kind,'peony')
  assert.equal(readScore(raw,new Map()).cues[0].kind,'peony')
  assert.ok(!Object.hasOwn(shapes,'twinkle'))
  for(const id of ['saturn','heart']){
    const layers=shellProfiles[id].generate().map(s=>s.fuel[3])
    assert.deepEqual(new Set(layers),id==='heart'?new Set([0]):new Set([0,1]))
  }
  assert.ok(shellProfiles.peony.generate().every(s=>s.fuel[0]>2.1))
})
test('low flowers stay at the shore and split flowers inherit the parent trajectory',()=>{
  const d=createDirector(42)
  for(const kind of Object.keys(shapes)){
    assert.ok(timbre[kind].every(Number.isFinite))
    d.play('free')
    d.add({kind,x:.35,y:.16},0)
    d.add({kind,x:.35,y:.48},0)
    const [a,b]=d.active(4)
    if(shapes[kind].low){
      assert.equal(a.height,b.height)
      assert.ok(a.height<3&&a.scale>b.scale)
    }else assert.ok(a.height>b.height)
  }
  for(const kind of ['mille','cross']){
    let parent,groups=0
    for(const star of shellProfiles[kind].generate()){
      if(!star.origin){parent=star;groups++;continue}
      const [x,y,z,k]=parent.velocity,t=star.fuel[1],f=(1-Math.exp(-t*k))/k
      assert.deepEqual(star.origin,[x*f,y*f-SHOW.gravity*(t-f)/k,z*f])
    }
    assert.ok(groups>=20)
  }
})
const p={x:.5,y:.26,kind:'peony',color:'#a0ffcc',power:1.45,trail:.55}
test('gestures produce bounded shot patterns and round-trip styled cues',()=>{
  const take=makeTake()
  for(const shape of ['single','pair','wave','stairs','fan']){
    const points=pattern(shape,{...p,x:.09,y:.16})
    assert.equal(new Set(points.map(r=>r.x)).size,points.length)
    for(const point of points)take.add(point,take.cues.length*2)
  }
  take.add(p,200)
  assert.equal(take.trimmed,true)
  const data=JSON.stringify({version:1,cues:take.cues})
  assert.deepEqual(readScore(data,new Map()).cues,take.cues)
  assert.deepEqual(decodeDraft(data),take.cues)
  assert.throws(()=>readScore(data.replace('1.45','99'),new Map()),/power/)
})
test('switches maintain appearances, lifetime and audio without restarting the clock',()=>{
  const d=createDirector()
  d.tempo('calm')
  const [start]=d.active(5)
  d.transition('free',5)
  d.transition('auto',6)
  const [kept]=d.active(6)
  assert.deepEqual(kept.look,start.look)
  assert.equal(kept.age,start.age+1)
  assert.equal(d.sounds(6,11).length,1)
  assert.equal(d.active(11).length,0)
  assert.equal(d.active(15).length,1)
})
