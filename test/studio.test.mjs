import test from 'node:test'
import assert from 'node:assert/strict'
import {timePoints,relocate,mirrorGroup,history,insertGroup,extractGroup,removeGroup} from '../src/arrange.js'
import {analyzePulse,arrangeBeats,snapGroup} from '../src/rhythm.js'
import {studioStore} from '../src/studioStore.js'
import {cue,score,MAX_CUES,MAX_LIVE} from '../src/director.js'

const rows=[cue(.2,.24,0,'peony'),cue(.6,.31,3.07,'fan'),cue(.33,.23,2,'ring')]
const group=new Set([0,1])
test('timeline uses bloom time for mixed groups and serializes back to launch gaps',()=>{
  const source=structuredClone(rows)
  assert.deepEqual(timePoints(rows).map(p=>p.burst),[307,307,814])
  const moved=relocate(rows,group,2.33)
  assert.deepEqual(moved.selection,[0,2])
  assert.deepEqual(moved.rows.map(p=>p.gap),[2.33,2.74,.33])
  assert.deepEqual(relocate(moved.rows,new Set(moved.selection),-2.33).rows,rows)
  assert.deepEqual(mirrorGroup(rows,group).rows.map(p=>p.x),[.8,.4,.33])
  assert.deepEqual(removeGroup(rows,group).rows,[{...rows[2],gap:5.07}])
  const duplicate=relocate(rows,group,6,true)
  assert.deepEqual(duplicate.selection,[3,4])
  assert.deepEqual(rows,source)
  const template=extractGroup(duplicate.rows,new Set(duplicate.selection))
  assert.deepEqual(template,rows.slice(0,2))
  const inserted=insertGroup([],template,6.08)
  assert.deepEqual(timePoints(inserted.rows).map(p=>p.burst),[608,608])
})
test('unsafe group operations fail atomically and retain the v1 limits',()=>{
  assert.throws(()=>relocate(rows,group,-.01),/升空/)
  assert.throws(()=>relocate(rows,group,25),/15/)
  assert.throws(()=>insertGroup(rows,Array(MAX_CUES).fill(rows[0]),4),/480/)
  assert.equal(insertGroup(rows,Array(MAX_LIVE).fill(rows[0]),4).rows.length,MAX_LIVE+rows.length)
  assert.equal(rows.length,3)
})
test('bounded undo and redo copy data, truncating only the abandoned branch',()=>{
  const h=history(3)
  for(const name of ['a','b','c','d'])h.remember(rows,1,name)
  const older=h.move(-1)
  assert.equal(older.name,'c');older.rows[1].x=.43
  assert.equal(h.move(-1).name,'b')
  assert.equal(h.canUndo,false)
  assert.deepEqual(h.move(1).rows,rows)
  h.remember(rows,0,'new')
  assert.equal(h.canRedo,false)
  assert.equal(h.move(-1).name,'c')
})
test('workspace round trips multiple drafts, rejects stale or corrupted storage, never replaces old draft',()=>{
  const data=new Map([['afterglow.score.v1','untouched']])
  const storage={getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v)}
  const a=studioStore(storage),b=studioStore(storage)
  const d={name:'晚风',scene:'fuji',key:'draft:1',rows}
  assert.ok(a.put(d,1))
  assert.equal(b.put(d,1),false)
  assert.ok(a.put({...d,key:'draft:2',name:'落日'},2))
  assert.ok(a.addTemplate('双花',rows.slice(0,2)))
  const c=studioStore(storage)
  assert.deepEqual(c.drafts.map(p=>p.name),['晚风','落日'])
  assert.deepEqual(c.templates[0].cues,rows.slice(0,2))
  assert.equal(c.put({...d,scene:'local-plate'},2),false)
  assert.ok(c.remove('draft:1'))
  assert.equal(studioStore(storage).drafts.length,1)
  data.set('afterglow.studio.v1','{bad')
  const broken=studioStore(storage)
  assert.equal(broken.locked,true)
  assert.equal(broken.put(d,2),false)
  assert.equal(data.get('afterglow.studio.v1'),'{bad')
  assert.equal(data.get('afterglow.score.v1'),'untouched')
})
test('local transient analysis finds onset times, aligns bursts and keeps long scores playable',()=>{
  const rate=12000,clip=new Float32Array(12*rate)
  assert.deepEqual(analyzePulse([clip],rate).beats,[])
  for(let i=0;i<24;i++)clip.fill(.67,i*6000,i*6000+120)
  const pulse=analyzePulse([clip],rate)
  assert.deepEqual(pulse.beats,Array.from({length:24},(_,i)=>i*.5))
  assert.equal(snapGroup(rows,group,pulse.beats),.43)
  assert.equal(snapGroup(rows,new Set([2]),pulse.beats),-.14)
  const cues=arrangeBeats(Array.from({length:6000},(_,i)=>i*.5))
  assert.equal(cues.length,MAX_CUES)
  assert.ok(timePoints(cues).every(p=>p.burst%50===0))
  assert.equal(score(cues).conflict,-1)
  assert.throws(()=>arrangeBeats([]))
})
