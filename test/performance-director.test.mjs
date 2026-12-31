import test from 'node:test'
import assert from 'node:assert/strict'
import * as engine from '../src/director.js'

test('long schedules find exact left boundaries, including duplicate triggers, in logarithmic reads',()=>{
  assert.equal(typeof engine.firstCueAtOrAfter,'function')
  const entries=Array.from({length:480},(_,i)=>({at:Math.floor(i/4)*1.337}))
  let reads=0
  const rows=new Proxy(entries,{get(target,key,receiver){if(/^\d+$/.test(String(key)))reads++;return Reflect.get(target,key,receiver)}})
  const origin=31.18,lapOffset=650.918
  for(const i of [0,4,208,476]){
    const at=origin+entries[i].at+lapOffset
    reads=0
    assert.equal(engine.firstCueAtOrAfter(rows,at,origin,lapOffset),i)
    assert.ok(reads<=10,`scanned ${reads} cues`)
    assert.equal(engine.firstCueAtOrAfter(rows,at+1e-7,origin,lapOffset),i+4)
  }
  assert.equal(engine.firstCueAtOrAfter(rows,Infinity,origin,lapOffset),480)
  assert.equal(engine.firstCueAtOrAfter([],0,0,0),0)
})
