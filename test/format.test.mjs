import {parsePack,MAX_LIVE} from '../src/format.js'
import {shapes,shellProfiles} from '../src/profiles.js'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
const pack=name=>JSON.parse(readFileSync(new URL('../扩展示例/'+name+'.json',import.meta.url)))
const parse=data=>parsePack(data,{shapes,profiles:shellProfiles,places:new Map([['fuji',{}]]),programs:new Map()})
test('all tutorials use the same contract as builtins',()=>{
  for(const name of ['01-场景','02-花型','03-编排','04-风过星野'])assert.ok(parse(pack(name)).version===1)
})
test('imports preserve overlapping scores beyond the default playback limit',()=>{
  const cues=Array(MAX_LIVE).fill({kind:'peony',x:.5,y:.3,gap:0})
  const data={version:1,credit:'test',scores:[{id:'burst',name:'齐放',cues}]}
  assert.equal(parse(data).scores[0].cues.length,MAX_LIVE)
  cues.push(cues[0])
  assert.equal(parse(data).scores[0].cues.length,MAX_LIVE+1)
  cues[MAX_LIVE]={...cues[0],gap:7}
  assert.equal(parse(data).scores[0].cues.length,MAX_LIVE+1)
})
test('invalid module fields fail before registration',()=>{
  const original=pack('04-风过星野')
  for(const change of [
    p=>p.scenes[0].surface='custom',
    p=>p.scores[0].scene='missing',
    p=>p.scores[0].cues[0].x=NaN,
    p=>p.flowers[0].id='willow',
    p=>p.flowers[0].shape='__proto__',
    p=>p.flowers[0].tint=[1,2,1],
    p=>p.flowers[0].generate='arbitrary',
    p=>p.flowers[0].name='<img>',
    p=>p.scores[0].cues[0].kind='nope',
    p=>p.scenes.push(p.scenes[0]),
    p=>p.credit='',
    p=>p.version=3,
    p=>p.flowers[0].tail=Infinity,
  ]){
    const data=structuredClone(original)
    change(data)
    assert.throws(()=>parse(data))
  }
  assert.equal(shellProfiles['rose-ring'],undefined)
})

test('module show descriptions share the same safe optional field',()=>{
  const data={version:1,credit:'fixture',scores:[{id:'show',name:'样例',description:'一段简介',scene:'fuji',cues:[{kind:'ring',x:.5,y:.3,gap:0}]}]}
  assert.equal(parse(data).scores[0].description,'一段简介')
  data.scores[0].description='<script>'
  assert.throws(()=>parse(data),/description/)
})
