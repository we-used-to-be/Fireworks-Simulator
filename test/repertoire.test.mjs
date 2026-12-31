import {test} from 'node:test'
import assert from 'node:assert/strict'
import {acts,collection,nextKey} from '../src/repertoire.js'
import {festivals} from '../src/festivals.js'
import {score,createDirector} from '../src/director.js'
import {roomResponse} from '../src/acoustics.js'
import {newSceneSpecs} from '../src/sceneCatalog.js'
import {surfaces} from '../src/format.js'

test('chapter boundaries stay inside each preset and start on the opening frame',()=>{
  for(const p of festivals){
    const list=acts[p.id]
    assert.equal(list[0][0],0)
    assert.equal(new Set(list.map(([,label])=>label)).size,list.length)
    for(let i=1;i<list.length;i++)assert.ok(list[i][0]>list[i-1][0]&&list[i][0]<score(p.cues).period)
  }
})

test('sequence wraps, shuffle excludes current, one item stays put',()=>{
  const keys=['a','b','c']
  assert.equal(nextKey(keys,'a','loop'),null)
  assert.equal(nextKey(['c'],'c','sequence'),null)
  assert.equal(nextKey(keys,'c','sequence'),'a')
  assert.equal(nextKey(keys,'removed','sequence'),'a')
  assert.equal(nextKey(keys,'b','random',()=>0),'a')
  assert.equal(nextKey(keys,'b','random',()=>.999),'c')
})

test('collection preserves order and missing references but not session-only imports',()=>{
  let raw
  const store={getItem:()=>raw,setItem:(k,v)=>raw=v}
  const list=collection(store),items=['a','b','c','module:d'],key=x=>x
  list.toggle('liked','b')
  for(const k of items)list.toggle('queue',k)
  list.earlier('c','a')
  assert.deepEqual(list.list('queue',items,key),['c','a','b','module:d'])
  const read=collection(store)
  assert.deepEqual(read.list('queue',items,key),['c','a','b'])
  assert.deepEqual(read.list('liked',items,key),['b'])
  assert.deepEqual(read.list('queue',['a','c'],key),['c','a'])
  read.remove('b')
  assert.deepEqual(read.list('liked',items,key),[])
  raw='{broken'
  assert.equal(collection(store).toggle('liked','x'),false)
  assert.equal(raw,'{broken')
})

test('every surface and vista has a bounded impulse response, event power follows the cue',()=>{
  for(const place of [...surfaces.map(surface=>({surface})),...newSceneSpecs]){
    const [wet,...echoes]=roomResponse(place)
    assert.ok(wet>0&&wet<1&&echoes.length)
    for(const [time,gain,pan] of echoes)
      assert.ok(time>.1&&time<1&&gain>0&&gain<.25&&Math.abs(pan)<1)
  }
  assert.equal(new Set(newSceneSpecs.map(roomResponse)).size,4)
  const d=createDirector(1)
  d.play('score',[{x:.48,y:.29,power:1.35,kind:'cross',gap:0}])
  assert.deepEqual(d.sounds(0,9).map(e=>e.power),[1.35,1.35,1.35])
})

test('a stale tab cannot overwrite newer saved favorites and playlist',()=>{
  let raw=null
  const storage={getItem:()=>raw,setItem:(_,v)=>raw=v}
  const first=collection(storage),second=collection(storage)
  assert.equal(first.toggle('liked','preset:letter'),true)
  assert.equal(first.toggle('queue','preset:new-year'),true)
  const saved=raw
  assert.equal(second.toggle('liked','preset:aurora'),false)
  assert.equal(raw,saved)
  assert.equal(second.has('liked','preset:aurora'),true) // session-only fallback
  const restored=collection(storage)
  assert.equal(restored.has('liked','preset:letter'),true)
  assert.equal(restored.has('queue','preset:new-year'),true)
  assert.equal(restored.has('liked','preset:aurora'),false)
})
