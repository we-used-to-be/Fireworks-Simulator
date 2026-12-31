import test from 'node:test'
import assert from 'node:assert/strict'
import {breeze,windTravel,meanWind,shoreWind} from '../src/show.js'
import {createDirector,cue} from '../src/director.js'

test('integrated gusts advect smoke monotonically and agree with the instantaneous wind',()=>{
  for(let i=0;i<1200;i++){
    const t=i*.1
    const v=(windTravel(t+.0001)-windTravel(t-.0001))/.0002
    assert.ok(Math.abs(v-breeze(t))<1e-7)
    assert.equal(meanWind(t,-1),breeze(t))
    assert.ok(meanWind(t,0)>0)
    const distance=age=>meanWind(t+age,age)*age
    assert.ok(distance(6)>distance(5.99))
    assert.ok(Math.abs(distance(6)-distance(2)-meanWind(t+6,4)*4)<1e-10)
  }
  const wind=amount=>shoreWind({bed:[0,1,0,amount,600]})
  assert.ok(wind(0)<wind(1)&&wind(1)<wind(2))
})
test('ballistic variation survives backward seeks, repeated draws and audio lookahead',()=>{
  const d=createDirector(3040)
  d.play('score',Array.from({length:9},()=>cue(.35,.3,0,'peony')))
  const get=t=>d.active(t).map(shot=>shot.look.variation)
  const start=get(3.6)
  assert.ok(start.every(v=>v>=-1&&v<=1))
  assert.equal(new Set(start).size,9)
  assert.notDeepEqual(get(d.period+3.6),start)
  d.sounds(0,2*d.period)
  assert.deepEqual(get(3.6),start)
})
