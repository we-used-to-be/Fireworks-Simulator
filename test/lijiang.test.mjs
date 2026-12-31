import test from 'node:test'
import assert from 'node:assert/strict'
import {basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {createDirector,placement,riverAim,score} from '../src/director.js'
import {SHOW,LI_WATER_LINE,delay} from '../src/show.js'
import {flightTime} from '../src/profiles.js'

// The original far-shore plate is now the public Lijiang scene. The separate
// near-channel proposal is not registered; retain its mathematical tests so
// the dormant, reusable riverAim helper doesn't lose coverage.
const rings=[.215,.5,.785].map(x=>({kind:'saturn',x,y:x===.5?.24:.31,power:1.22,gap:0}))
const fountains=[.145,.323,.5,.677,.855].map((x,i)=>({
  kind:'waterburst',x,y:.39,power:.91,gap:i===0?3.07:0
}))
const aspects=[360/780,16/9,21/9]
const solo={kind:'chrysanthemum',x:.5,y:.3,gap:0}
const project=(s,aspect,line)=>{
  const f=SHOW.focal*Math.min(1,aspect/1.03)/SHOW.range
  return {x:.5+s.east*f/aspect,y:1-line-(s.height-SHOW.eye)*f}
}
const clampPan=x=>Math.max(-.85,Math.min(.85,x/SHOW.range))

test('optional legacy near-channel math keeps rings in open sky and low flowers inside the river',()=>{
  const cues=[...rings,...fountains]
  const live=cues.map((row,i)=>({...row,...placement(row,16/9,true,i<3?3:5)}))
  assert.equal(live.length,8)
  for(const [i,s] of live.entries()){
    const {x,y}=project(s,16/9,LI_WATER_LINE)
    if(i<3){
      assert.ok(x>.26&&x<.74&&y>.16&&y<.35)
      assert.ok(s.scale>.75&&s.scale<.92)
    }else{
      assert.ok(x>.34&&x<.70&&y>.83&&y<.85)
      assert.ok(s.scale>.37&&s.scale<.54)
    }
  }
  assert.ok(live[1].scale>live[0].scale)
  assert.ok(live[5].scale>live[3].scale)
})

test('optional legacy near-channel math responds to the supplied same-flight cohort without mixing low and high groups',()=>{
  const single=placement(solo,16/9,true,1).scale
  const group=placement(solo,16/9,true,5).scale
  assert.ok(single>1)
  assert.ok(group<single)
  // A caller retaining the original cohort size gets exactly the same scale
  // after other particles expire, independent of the supplied unrelated cues.
  assert.equal(placement(solo,16/9,true,5).scale,group)
  function placeByCohort(cues){
    const {rows}=score(cues)
    return rows.map(row=>placement(row,16/9,true,rows.filter(s=>s.at===row.at&&flightTime(s.kind)===flightTime(row.kind)).length).scale)
  }
  assert.deepEqual(placeByCohort([...rings,...fountains]).slice(0,3),placeByCohort(rings))
})

test('optional legacy near-channel manual projection still agrees with riverAim in all three aspect ratios',()=>{
  for(const aspect of aspects){
    const row={kind:'saturn',x:.09,y:.48}
    const p=placement(row,aspect,true),aim=riverAim(row,aspect)
    const {x,y}=project(p,aspect,LI_WATER_LINE)
    assert.ok(Math.abs(x-aim.x)<1e-6)
    assert.ok(Math.abs(y-aim.y)<1e-6)
    assert.equal(p.scale,aim.scale)
  }
})

test('current Lijiang far-shore scene preserves all authored cue positions, age, appearance and scale on scene switches',()=>{
  const d=createDirector(1),cues=[...rings,...fountains]
  assert.ok(d.play('score',cues))
  const period=d.period
  const before=d.active(4.35)
  assert.equal(before.length,8)
  for(const [i,s] of before.entries()){
    assert.equal(s.x,cues[i].x)
    assert.equal(s.y,cues[i].y)
    assert.equal(s.kind,cues[i].kind)
    const p=placement(cues[i],16/9,false)
    assert.equal(s.east,p.east)
    assert.equal(s.height,p.height)
    assert.equal(s.scale,p.scale)
  }
  d.surface('river',4.35,'lijiang')
  assert.deepEqual(d.active(4.35),before)
  assert.equal(d.period,period)
  const remain=d.active(7.1)
  assert.ok(remain.length<=before.length)
  d.surface('river',7.1,'custom-river')
  assert.deepEqual(d.active(7.1),remain)
  d.surface('lake',7.1,'fuji')
  assert.deepEqual(d.active(7.1),remain)
  assert.equal(d.period,period)
})

test('current Lijiang scale depends on the authored shot, not group membership or neighbours expiring',()=>{
  const d=createDirector(1)
  d.surface('river',0,'lijiang')
  assert.ok(d.play('score',[solo]))
  const single=d.active(4)[0].scale
  assert.equal(single,placement(solo,16/9,false).scale)
  assert.ok(d.play('score',[solo,...[.15,.3,.7,.85].map(x=>({...solo,x,kind:'peony'}))]))
  const group=d.active(4)[0].scale
  assert.equal(group,single)
  const remaining=d.active(7.1)
  assert.equal(remaining.length,1)
  assert.equal(remaining[0].scale,group)
  assert.ok(d.play('score',[...rings,...fountains]))
  const mixed=d.active(4.35)
  assert.ok(d.play('score',rings))
  assert.deepEqual(d.active(4.35).map(s=>s.scale),mixed.slice(0,3).map(s=>s.scale))
})

test('current Lijiang manual aim and spatial sound follow the standard lake projection on phone, desktop and ultrawide',()=>{
  for(const aspect of aspects){
    const d=createDirector(1);d.resize(aspect,1);d.play('free');d.surface('river',0,'lijiang')
    const row={kind:'saturn',x:.09,y:.48}
    assert.equal(d.add(row,0),'ok')
    const [shot]=d.active(1),p=placement(row,aspect,false)
    assert.equal(shot.east,p.east)
    assert.equal(shot.height,p.height)
    assert.equal(shot.scale,p.scale)
    const {x,y}=project(shot,aspect,SHOW.horizon)
    assert.ok(Math.abs(x-row.x)<1e-6)
    assert.ok(Math.abs(y-row.y)<1e-6)
    const [lift,bloom]=d.sounds(0,5)
    assert.equal(lift.key,'lift')
    assert.equal(bloom.key,'bloom')
    assert.equal(lift.pan,clampPan(shot.east-5))
    assert.equal(bloom.pan,clampPan(shot.east))
    assert.ok(Math.abs(lift.t-delay(0,shot.east-5,SHOW.range+2))<1e-9)
    assert.ok(Math.abs(bloom.t-flightTime(row.kind)-delay(shot.height,shot.east))<1e-9)
  }
})

test('current Lijiang registers the original far-shore plate only; dormant bend/moonlit assets cannot be accidentally assigned',async()=>{
  // Execute the actual built-in content registry. The esbuild loader turns
  // each binary import into its basename so this unit test need not decode
  // oversized textures. It accepts a later lossless WebP of the same plate.
  const entry=fileURLToPath(new URL('../src/content.js',import.meta.url))
  const {outputFiles}=await build({entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm',plugins:[{
    name:'fixture-asset-identity',setup(b){
      b.onLoad({filter:/\.(png|jpe?g|webp|mp3|wav)$/},args=>({contents:'export default '+JSON.stringify(basename(args.path)),loader:'js'}))
    }
  }]})
  const {places}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
  const scene=places.get('lijiang')
  assert.ok(scene)
  assert.match(scene.plate,/^lijiang\.(png|webp)$/)
  assert.equal(scene.surface,'river')
  assert.equal(scene.horizonUV,.205)
  assert.equal(scene.moonU,.279)
  assert.ok([...places.values()].every(p=>!/^lijiang-(bend|moonlit)\./.test(p.plate)))
})
