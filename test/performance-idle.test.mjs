import test from 'node:test'
import assert from 'node:assert/strict'
import * as scheduling from '../src/adaptive.js'

test('pointer activity coalesces hundreds of timeout requests while delaying hide to the last event',()=>{
  assert.equal(typeof scheduling.idleTimer,'function')
  let time=0,serial=0,hide=0,scheduled=0
  const tasks=new Map()
  const timer=scheduling.idleTimer(()=>time,()=>hide++, (fn,ms)=>{scheduled++;tasks.set(++serial,{fn,at:time+ms});return serial},id=>tasks.delete(id))
  const advance=t=>{time=t;for(const [id,task] of tasks){if(task.at<=time){tasks.delete(id);task.fn()}}}
  for(let i=0;i<250;i++){time=i*4;timer.touch(2000)}
  assert.equal(tasks.size,1);assert.equal(scheduled,1)
  advance(2000);assert.equal(hide,0);assert.equal(tasks.size,1);assert.equal(scheduled,2)
  advance(2995);assert.equal(hide,0);advance(2996);assert.equal(hide,1);assert.equal(tasks.size,0)
})
test('a changed sound policy may shorten the hide deadline; cancellation releases the timer',()=>{
  assert.equal(typeof scheduling.idleTimer,'function')
  let time=0,id=0,hide=0,scheduled=new Map()
  const timer=scheduling.idleTimer(()=>time,()=>hide++,(fn,ms)=>{scheduled.set(++id,{fn,at:time+ms});return id},id=>scheduled.delete(id))
  timer.touch(4150);time=10;timer.touch(2100);assert.equal(scheduled.size,1)
  const task=[...scheduled.values()][0];assert.equal(task.at,2110)
  time=100;timer.cancel();assert.equal(scheduled.size,0);assert.equal(hide,0)
})
