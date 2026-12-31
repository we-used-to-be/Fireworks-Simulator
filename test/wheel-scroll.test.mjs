import test from 'node:test'
import assert from 'node:assert/strict'
import {horizontalWheelTarget} from '../src/wheelScroll.js'
const pixel=(deltaY,options={})=>({deltaY,deltaX:0,deltaMode:0,...options})
test('vertical wheel moves horizontally in both directions and normalizes each delta mode',()=>{
  assert.equal(horizontalWheelTarget(pixel(80),100,400,200),180)
  assert.equal(horizontalWheelTarget(pixel(-80),100,400,200),20)
  assert.equal(horizontalWheelTarget(pixel(3,{deltaMode:1}),100,400,200,16),148)
  assert.equal(horizontalWheelTarget(pixel(-1,{deltaMode:2}),250,400,200),50)
  assert.equal(horizontalWheelTarget(pixel(400),100,400,200),400)
})
test('wheel boundaries, no overflow, native horizontal/dual-axis, modifiers remain unconsumed',()=>{
  const ask=e=>horizontalWheelTarget(e,0,400,200)
  assert.equal(ask(pixel(-50)),undefined)
  assert.equal(horizontalWheelTarget(pixel(50),400,400,200),undefined)
  assert.equal(horizontalWheelTarget(pixel(50),399,400,200),undefined)
  assert.equal(horizontalWheelTarget(pixel(50),0,0,200),undefined)
  for(const options of [{deltaX:8},{deltaX:-2},{ctrlKey:true},{shiftKey:true},{altKey:true},{metaKey:true}])assert.equal(ask(pixel(50,options)),undefined)
})
