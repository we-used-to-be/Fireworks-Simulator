import test from 'node:test'
import assert from 'node:assert/strict'
import * as scheduling from '../src/adaptive.js'

test('paused and manual frames have no outstanding rAF; resume owns one callback',()=>{
  assert.equal(typeof scheduling.frameLoop,'function')
  let eligible=true,id=0,draws=0
  const queue=new Map()
  const loop=scheduling.frameLoop(()=>eligible,()=>draws++,fn=>{queue.set(++id,fn);return id},id=>queue.delete(id))
  const tick=()=>{const entry=queue.entries().next().value;assert.ok(entry);queue.delete(entry[0]);entry[1]()}
  loop.sync();loop.sync();assert.equal(queue.size,1)
  tick();assert.equal(draws,1);assert.equal(queue.size,1)
  eligible=false;loop.sync();assert.equal(queue.size,0)
  eligible=true;loop.sync();loop.sync();tick();assert.equal(draws,2);assert.equal(queue.size,1)
  loop.dispose();assert.equal(queue.size,0);loop.sync();assert.equal(queue.size,0)
})
test('disabling during the rendering callback prevents scheduling an extra frame',()=>{
  assert.equal(typeof scheduling.frameLoop,'function')
  let eligible=true,queued
  const loop=scheduling.frameLoop(()=>eligible,()=>{eligible=false;loop.sync()},fn=>(queued=fn,1),()=>{queued=null})
  loop.sync();const fn=queued;queued=null;fn();assert.equal(queued,null)
})
