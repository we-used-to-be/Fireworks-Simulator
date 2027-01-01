import test from 'node:test'
import assert from 'node:assert/strict'
import {shellProfiles,flightTime} from '../src/profiles.js'
import {festivals} from '../src/festivals.js'
import {score,decodeDraft,placement,createDirector,MAX_LIVE} from '../src/director.js'
import {readScore,promptFor} from '../src/scoreJson.js'
import {timbre} from '../src/acoustics.js'

const places=new Map([['uyuni',{id:'uyuni',name:'Salt'}]])
const sequence=digits=>Array.from(digits,(digit,i)=>({kind:'digit'+digit,x:.23+i*.18,y:.26,gap:0,power:.95,color:'#ffbb77'}))
test('digits are independent, reproducible planar glyphs with audible and serializable profiles',()=>{
  const glyphs=[]
  for(let i=0;i<10;i++){
    const kind='digit'+i,p=shellProfiles[kind]
    assert.ok(p,kind)
    assert.equal(p.digit,i)
    const stars=p.generate()
    assert.ok(stars.length>=100)
    assert.deepEqual(stars,p.generate())
    assert.ok(stars.every(s=>s.velocity[2]===0&&s.fuel[3]===0))
    assert.ok(timbre[kind].every(Number.isFinite))
    glyphs.push(JSON.stringify(stars.map(s=>s.velocity.slice(0,2))))
    assert.match(promptFor(places,'uyuni',60),new RegExp(kind))
  }
  assert.equal(new Set(glyphs).size,10)
  const cues=sequence('2027')
  assert.deepEqual(decodeDraft(JSON.stringify({version:1,cues})),cues)
  assert.deepEqual(readScore(JSON.stringify({version:1,name:'Digits',scene:'uyuni',cues}),places).cues,cues)
  for(const aspect of [16/9,844/390]){
    const scales=cues.map(c=>placement(c,aspect).scale)
    assert.ok(scales.every(s=>s===scales[0]))
  }
})
test('new year preset has two isolated and readable four-digit tableaux and a 60 second loop',()=>{
  const preset=festivals.find(p=>p.id==='new-year')
  assert.ok(preset)
  const {rows,period,peak,conflict}=score(preset.cues)
  assert.equal(period,60)
  assert.equal(conflict,-1)
  assert.ok(peak>=24&&peak<=30)
  const digits=rows.filter(r=>/^digit[0-9]$/.test(r.kind))
  assert.deepEqual(digits.map(r=>r.kind.slice(-1)),Array.from('20262027'))
  assert.ok(digits.slice(0,4).every(r=>r.at===digits[0].at))
  assert.ok(digits.slice(4).every(r=>r.at===digits[4].at))
  assert.ok(digits[4].at-digits[0].at>=9.5)
  for(const limit of [MAX_LIVE,32]){
  const director=createDirector()
  director.setLiveLimit(limit,0)
  assert.ok(director.play('score',preset.cues))
  for(const offset of [0,4]){
    const t=digits[offset].at+flightTime(digits[offset].kind)+2
    const on=director.active(t).filter(r=>r.age>=0)
    assert.equal(on.length,4)
    assert.deepEqual(on.map(r=>r.kind),digits.slice(offset,offset+4).map(r=>r.kind))
  }
  }
})
