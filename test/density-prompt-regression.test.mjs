import test from 'node:test'
import assert from 'node:assert/strict'
import {promptFor} from '../src/scoreJson.js'
const places=new Map([['fuji',{id:'fuji',name:'富士山河口湖'}]])
test('提示词明确保护关键波次与完整数字并鼓励主动控制峰值',()=>{
 const prompt=promptFor(places,'fuji',60,128)
 assert.match(prompt,/128 枚/)
 assert.match(prompt,/数字组合.*完整/)
 assert.match(prompt,/先削减.*旧余烬/)
 assert.match(prompt,/不延迟/)
 assert.match(prompt,/可在上一波余烬尚未消散时/)
})
