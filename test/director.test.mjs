import test from 'node:test'
import assert from 'node:assert/strict'
import {SHOW,project} from '../src/show.js'
import {trio,lakeside,volley as finale} from '../src/programs.js'
import {MAX_LIVE,aim,cue,decodeDraft,createDirector,placement,score,burnAge,SLOT} from '../src/director.js'

const fan=[.17,.39,.61,.83].map(x=>cue(x,.31,0))
const volley=Array.from({length:MAX_LIVE},(_,i)=>fan[i%fan.length])
test('built-in programmes fit the live budget across a loop boundary',()=>{
  for(const make of [trio,lakeside,finale]){
    const rows=make(),d=createDirector()
    assert.equal(d.play('score',rows),true)
    const {period}=score(rows)
    assert.equal(d.sounds(0,2*period).filter(e=>e.key==='bloom').length,2*rows.length)
    assert.equal(d.sounds(0,2*period).filter(e=>e.key==='lift').length,2*rows.length)
    rows[0].x=0
    assert.notEqual(make()[0].x,0)
  }
})
test('the opening is preserved, with a gradual and monotone slowdown',()=>{
  assert.equal(burnAge(.8),.8)
  assert.ok(burnAge(3.9)<2.78&&burnAge(4.2)>2.78)
  for(let i=1;i<=640;i++)assert.ok(burnAge(i/100)>burnAge((i-1)/100))
})
test('sky targeting agrees with the actual perspective projection',()=>{
  for(const [w,h] of [[1920,1080],[1366,768],[360,780]])for(const row of fan){
    const p=placement(row,w/h)
    const [x,y]=project([p.east,p.height,SHOW.range],w,h)
    assert.ok(Math.abs(x-row.x*w)<.01&&Math.abs(y-row.y*h)<.01)
  }
  assert.deepEqual(aim(-.2,1),{x:.09,y:.48})
})
test('manual firing waits once all live slots are in use',()=>{
  const d=createDirector();d.play('free')
  for(const row of volley)assert.equal(d.add(row,0),'ok')
  assert.equal(d.add(fan[0],SLOT-.001),'full')
  assert.equal(d.active(.3).length,MAX_LIVE)
  assert.equal(d.sounds(0,SLOT).length,2*MAX_LIVE)
  assert.ok(d.sounds(0,SLOT).every(e=>e.group===MAX_LIVE))
  assert.equal(d.add(fan[0],SLOT),'ok')
  assert.equal(d.active(SLOT).length,1)
})
test('auto gives way to live input without dropping existing voices',()=>{
  const d=createDirector()
  for(const row of fan)d.add(row,0)
  assert.equal(d.active(3).length,4)
  assert.equal(d.sounds(0,12).length,8)
  assert.equal(d.active(33).length,1)
  d.reset()
  assert.equal(d.active(3).length,1)
})
test('a score protects its upcoming slots and loops, with manual inserts kept separate',()=>{
  const d=createDirector()
  const plan=[cue(.2,.3,0),cue(.4,.32,2),cue(.7,.31,0)]
  const {period}=score(plan)
  assert.equal(d.play('score',plan),true)
  for(let i=0;i<MAX_LIVE-plan.length;i++)assert.equal(d.add(fan[0],.2),'ok')
  assert.equal(d.add(fan[1],.3),'reserved')
  assert.equal(d.active(2).length,MAX_LIVE)
  assert.equal(d.active(period+2).length,3)
  for(let i=0;i<MAX_LIVE-plan.length;i++)assert.equal(d.add(fan[1],period-.5),'ok')
  assert.equal(d.add(fan[2],period-.4),'reserved')
  assert.equal(d.sounds(period,period+10).filter(e=>e.key==='bloom').length,MAX_LIVE)
  assert.equal(d.sounds(period+10,2*period).length,0)
})
test('gap validation uses a sliding live window, not the total show size',()=>{
  assert.equal(score([...volley,cue(.5,.3,0)],MAX_LIVE).conflict,MAX_LIVE)
  assert.equal(score([...volley,cue(.5,.3,0)]).conflict,-1)
  assert.equal(score([...volley,cue(.5,.3,9.5)]).conflict,-1)
  const d=createDirector()
  assert.equal(d.play('score',[...volley,...fan]),true)
  assert.equal(d.mode,'score')
  assert.equal(d.active(0).length,MAX_LIVE)
  assert.equal(d.cues().length,MAX_LIVE+fan.length)
})
test('simultaneous sound direction and attenuation share the scheduled positions',()=>{
  const d=createDirector();d.play('score',fan)
  const events=d.sounds(0,10)
  assert.equal(events.length,8)
  assert.ok(events[0].pan*events[1].pan<0)
  assert.ok(events.every(e=>e.group===4))
  assert.equal(d.sounds(0,events[0].t).length,0)
  assert.equal(d.sounds(events[0].t,10).length,8)
})
test('draft version, type and numeric fields are validated',()=>{
  const saved=cues=>JSON.stringify({version:1,cues})
  assert.deepEqual(decodeDraft(saved(fan)),fan)
  assert.throws(()=>decodeDraft('{"version":2,"cues":[]}'))
  assert.throws(()=>decodeDraft(saved([{...fan[0],kind:'__proto__'}])))
  assert.throws(()=>decodeDraft(saved([{...fan[0],gap:-1}])))
})
