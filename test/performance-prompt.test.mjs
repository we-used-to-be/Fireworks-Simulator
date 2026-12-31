import test from 'node:test'
import assert from 'node:assert/strict'
import {promptFor,readScore} from '../src/scoreJson.js'
import {newSceneSpecs} from '../src/sceneCatalog.js'

test('AI prompt describes new landscape staging and decoration shapes while keeping current JSON constraints',()=>{
  const old=['reed-bank','fuji','uyuni','tekapo','lijiang','baikal','glacier','maldives','geneva'].map(id=>({id,name:id}))
  const places=new Map([...old,...newSceneSpecs].map(s=>[s.id,s]))
  const prompt=promptFor(places,'crater-lake',60)
  const lines=prompt.split('\n')
  const design=lines.find(s=>s.startsWith('苇岸适合'))
  for(const name of ['马瑟森湖','火山口湖','罗弗敦峡湾','罗卡角海岸'])assert.ok(!design.includes(name),name)
  const flowers=lines.find(s=>s.startsWith('金菊有'))
  for(const name of ['金色锦柳','环形双层牡丹','银色闪烁星雨'])assert.ok(flowers.includes(name),name)
  assert.match(prompt,/数字.*单色/)
  for(const id of ['baikal','glacier','maldives','geneva'])assert.ok(!prompt.includes(id))
  assert.equal(readScore(lines.at(-1),places).scene,'tekapo')
})
