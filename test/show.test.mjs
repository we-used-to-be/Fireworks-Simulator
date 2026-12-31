import test from 'node:test'
import assert from 'node:assert/strict'
import {SHOW,EVENTS,clock,project,chrysanthemum,starPosition,eventsBetween} from '../src/show.js'

test('pause, resume and restart use a monotonic clock',()=>{
  const c=clock();c.start(903);c.stop(907)
  assert.equal(c.read(913),4);c.resume(920)
  assert.equal(c.read(921),5)
  c.replay(925);assert.equal(c.read(925),0);assert.equal(c.serial,1)
})
test('three frame cadences reconstruct every star from the same event',()=>{
  const stars=chrysanthemum()
  assert.deepEqual(chrysanthemum(),stars)
  for(const hz of [30,60,120]){
    const c=clock();c.start(1)
    for(let f=0;f<=hz*8;f++){
      const elapsed=c.read(1+f/hz)
      if(f%(hz/10)||elapsed<5.2)continue
      for(const star of stars){
        const expected=starPosition(star.velocity,Math.round(elapsed*10)/10-SHOW.burst)
        const actual=starPosition(star.velocity,elapsed-SHOW.burst)
        const [x,y]=project(expected,1920,1080),[u,v]=project(actual,1920,1080)
        assert.ok(Math.hypot(u-x,v-y)<1)
      }
    }
  }
})
test('launch and burst propagation, half-open lookahead, wrap and late enable',()=>{
  assert.ok(Math.abs(EVENTS[0].at-SHOW.lift-.643)<.002)
  assert.ok(Math.abs(EVENTS[1].at-SHOW.burst-.663)<.002)
  const t=EVENTS[0].at
  assert.equal(eventsBetween(0,t).length,0)
  assert.equal(eventsBetween(t,t+.02).length,1)
  assert.equal(eventsBetween(8,30).length,0)
  assert.deepEqual(eventsBetween(29,36).map(e=>e.key),['lift','bloom'])
  for(const hz of [30,60,120]){
    let all=[]
    for(let f=0;f<90*hz;f++)all.push(...eventsBetween(f/hz,(f+1)/hz))
    assert.equal(all.length,6)
  }
})
test('horizontal mirror includes observer height for each depth band',()=>{
  for(const z of [165,218,300])for(const eye of [.88,1.27]){
    const [x,y]=project([12,50+SHOW.eye-eye,z],1920,1080)
    const [u,v]=project([12,50+eye-SHOW.eye,z],1920,1080,true)
    assert.equal(x,u)
    assert.ok(Math.abs(v+y-2*1080*(1-SHOW.horizon)-2*eye*1080*SHOW.focal/z)<1e-6)
  }
})
