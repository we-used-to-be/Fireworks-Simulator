import test from 'node:test'
import assert from 'node:assert/strict'
import {surfaces,sceneSpec,parsePack} from '../src/format.js'
import {shapes,shellProfiles} from '../src/profiles.js'

const base={id:'custom',name:'新景',plate:'baikal',horizonUV:.26,moonU:-1,wave:0}

test('new surface indices append to the original five and support validated portrait focus',()=>{
  assert.deepEqual(surfaces,['reeds','lake','salt','alpine','river','harbor','dry'])
  const dry=sceneSpec({...base,surface:'dry',focusU:.24})
  assert.equal(dry.focusU,.24)
  assert.equal(dry.bed[0],0)
  assert.equal(sceneSpec({...base,surface:'harbor'}).bed[0],.5)
  const old=sceneSpec({...base,surface:'lake'})
  assert.equal(Object.hasOwn(old,'focusU'),false)
  for(const focusU of [-1,1.1,'bad',NaN])assert.throws(()=>sceneSpec({...base,surface:'dry',focusU}),/focusU/)
})

test('nine builtins retain six available imported scene slots',()=>{
  const ids=['reed-bank','fuji','uyuni','tekapo','lijiang','baikal','glacier','maldives','geneva']
  const places=new Map(ids.map(id=>[id,{}]))
  const parse=(existing,scenes)=>parsePack({version:1,credit:'fixture',scenes},{shapes,profiles:shellProfiles,places:existing,programs:new Map()})
  const make=id=>({...base,id,surface:'dry',focusU:.24})
  for(const names of [['custom-a','custom-b','custom-c'],['custom-d','custom-e','custom-f']]){
    const result=parse(places,names.map(make))
    for(const item of result.scenes)places.set(item.id,item)
  }
  assert.equal(places.size,15)
  assert.throws(()=>parse(places,[make('custom-g')]),/本次会话数量已满/)
})

test('removed landmark identifiers are not silently mapped to new locations',()=>{
  const ids=['reed-bank','fuji','uyuni','tekapo','lijiang','baikal','glacier','maldives','geneva']
  const places=new Map(ids.map(id=>[id,{}]))
  const load=scene=>parsePack({version:1,credit:'fixture',scores:[{id:'imported',name:'Fixture',scene,cues:[{kind:'peony',x:.4,y:.25,gap:0}]}]},{shapes,profiles:shellProfiles,places,programs:new Map()})
  for(const id of ['sydney','london','singapore','monument'])assert.throws(()=>load(id),/scene/)
  for(const id of ids)assert.equal(load(id).scores[0].scene,id)
})
