import test from 'node:test'
import assert from 'node:assert/strict'
import {appearance,shellProfiles} from '../src/profiles.js'
import {createDirector,cue} from '../src/director.js'
import {delay,SHOW,random} from '../src/show.js'
import {launchSample} from '../src/acoustics.js'
test('heart is smaller than before with substantial uniform interior and single particle layer',()=>{
 const stars=shellProfiles.heart.generate()
 assert.ok(stars.length>=240)
 assert.ok(stars.every(s=>s.fuel[3]===0))
 assert.ok(Math.max(...stars.map(s=>Math.abs(s.velocity[0])))<52)
 assert.ok(stars.filter(s=>Math.hypot(...s.velocity.slice(0,2))<25).length>45)
 assert.ok(stars.some(s=>s.velocity[0]<-42)&&stars.some(s=>s.velocity[0]>42))
 const rng=random(144),colors=new Set()
 for(let i=0;i<100;i++){
   const {palette}=appearance('heart',rng)
   assert.deepEqual(palette[0],palette[1])
   colors.add(JSON.stringify(palette[0]))
 }
 assert.ok(colors.size>=5)
})
test('each airborne shot emits exactly one propagated lift with separate group, and none for low shots',()=>{
 const d=createDirector(4)
 d.play('score',[cue(.4,.3,0,'heart'),cue(.6,.32,0,'heart'),cue(.5,.29,0,'fan')])
 const all=d.sounds(0,7)
 const lift=all.filter(e=>e.key==='lift')
 assert.equal(lift.length,2);assert.ok(lift.every(e=>e.group===2))
 assert.ok(lift.every(e=>e.t<1&&e.t>.63))
 assert.deepEqual(d.sounds(0,lift[0].t),all.filter(e=>e.t<lift[0].t))
 assert.equal(d.sounds(lift[0].t,7).filter(e=>e.key==='lift').length,2)
 assert.equal(all.filter(e=>e.key==='bloom').length,3)
})
test('launch transient is deterministic, brief, spectrally tame and finite',()=>{
 const wave=launchSample(48000,0)
 assert.deepEqual(wave,launchSample(48000,0))
 assert.notDeepEqual(wave,launchSample(48000,1))
 assert.ok(wave.length<=48000*.6)
 assert.ok(wave.every(Number.isFinite))
 assert.ok(Math.max(...wave.map(Math.abs))>.03)
 assert.ok(Math.max(...wave.map(Math.abs))<=.32)
 assert.ok(Math.abs(wave.at(-1))<.002)
})
