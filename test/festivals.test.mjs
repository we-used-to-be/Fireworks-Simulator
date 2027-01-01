import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {festivals,blossoms} from '../src/festivals.js'
import {createDirector,score,MAX_CUES} from '../src/director.js'
import {promptFor,readScore} from '../src/scoreJson.js'
import {shellProfiles,flightTime} from '../src/profiles.js'

const places=new Map(['reed-bank','tekapo','uyuni','fuji','lijiang'].map(id=>[id,{id,name:id}]))
const json=data=>JSON.stringify({version:1,name:'晚风',scene:'tekapo',...data})
const step={kind:'peony',x:.5,y:.33,gap:0}

test('feature shows round-trip, have distinct arcs and reach the advertised loop times',()=>{
  assert.equal(festivals.length,8)
  assert.deepEqual(festivals.slice(0,4).map(p=>p.id),['letter','crossing','mirror','new-year'])
  for(const [i,{name,cues,scene}] of festivals.slice(0,3).entries()){
    const text=readFileSync(new URL('../编排预览/'+name+'.json',import.meta.url),'utf8')
    assert.deepEqual(readScore(text,places),{version:1,name,cues,scene})
    const {period,rows,peak,conflict}=score(cues)
    assert.deepEqual([period,peak,conflict],[[60,29,-1],[180,27,-1],[300,27,-1]][i])
    const d=createDirector(5)
    d.setLiveLimit(32,0)
    assert.ok(d.play('score',cues))
    const events=d.sounds(0,period*2)
    for(const [key,count] of [['lift',cues.filter(c=>flightTime(c.kind)>0).length],
      ['bloom',cues.length],['split',cues.filter(c=>shellProfiles[c.kind].split).length]])
      assert.equal(events.filter(e=>e.key===key).length,2*count)
    assert.equal(d.active(period-2).length,0)
    assert.equal(d.active(period+rows[0].at+.001).length,d.active(rows[0].at+.001).length)
    assert.equal(Math.max(...rows.map(r=>d.active(r.at+.001).length)),peak)
    assert.equal(new Set(cues.map(c=>c.kind)).size,[17,18,18][i])
    assert.ok(rows.every(row=>row.color))
    const openings=rows.map(r=>Math.round((r.at+flightTime(r.kind))*100))
    // The last visible chord is not necessarily the last twelve launches.
    const finale=rows.filter((r,j)=>openings[j]===Math.max(...openings))
    assert.equal(finale.length,12)
    assert.ok(finale.some(c=>c.kind===(i===1?'willow':'brocade')))
    const times=[...new Set(openings)].sort((a,b)=>a-b)
    const chords=times.map(t=>openings.filter(v=>v===t).length)
    assert.equal(chords.at(-1),12)
    assert.ok(chords.filter(n=>n>=5).length>=[7,34,23][i])
    assert.ok(new Set(openings.map(t=>Math.floor(t/100))).size>=[36,95,140][i])
    assert.ok(times.every((t,j)=>!j||t-times[j-1]<=550))
    // Count actual openings in a short window, never occupied slots or rockets.
    let full=0
    for(let t=0;t<period*100;t+=10){
      if(openings.filter(v=>v<=t&&v>t-280).length>=3)full++
    }
    assert.ok(full>=period*10*.74)
    assert.ok(times.some(t=>{
      const group=rows.filter((r,j)=>openings[j]===t)
      return group.length>=5&&new Set(group.map(r=>r.kind)).size===1&&
        group.every(r=>group.some(s=>Math.abs(s.x+r.x-1)<.002&&r.y===s.y))
    }))
  }
})
test('short showcase introduces seven new shapes and ends on its largest group',()=>{
  const {rows,peak,period,conflict}=score(blossoms.cues)
  assert.equal(period,36)
  assert.equal(conflict,-1)
  assert.equal(rows[0].kind,'waterburst')
  assert.equal(new Set(rows.map(r=>r.kind)).size,7)
  assert.equal(peak,6)
})
test('AI prompt enumerates the live catalog and contains a valid example',()=>{
  const prompt=promptFor(places,'fuji',180)
  for(const key of [...['reed-bank','fuji','uyuni','tekapo','lijiang'],...Object.keys(shellProfiles),'180 秒','18 枚','3.07 秒'])assert.ok(prompt.includes(key))
  for(const id of ['baikal','glacier','maldives','geneva'])assert.ok(!prompt.includes(id))
  const example=prompt.split('\n').at(-1)
  const p=readScore('```json\n'+example+'\n```',places)
  assert.equal(p.scene,'fuji')
  assert.equal(p.cues.length,3)
  assert.deepEqual(readScore(JSON.stringify(p.cues),places).cues,p.cues)
})
test('JSON rejects unsupported data but allows high density',()=>{
  const cues=[step]
  for(const data of [{version:2,cues},{scene:'bad',cues},{cues:[]},{cues,js:'x'},
    {cues:[{...step,x:1}]},{cues:[{...step,kind:'missing'}]},{cues:[{...step,gap:-1}]},
    {cues:[{...step,at:0}]},{cues:Array(MAX_CUES+1).fill(step)}]){
    assert.throws(()=>readScore(json(data),places))
  }
  assert.throws(()=>readScore('x'.repeat(131073),places),/128 KiB/)
  assert.throws(()=>readScore('{',places),/JSON/)
  assert.equal(readScore(json({cues:Array(19).fill(step)}),places).cues.length,19)
  const dense=Array(MAX_CUES).fill({...step,x:1/3,y:2/7,power:1.123456789012345,trail:.9876543210987654,color:'#ffeedd',gap:2})
  assert.deepEqual(readScore(json({cues:dense}),places).cues,dense)
  assert.equal(readScore(json({cues:Array(MAX_CUES).fill({...step,gap:2})}),places).cues.length,MAX_CUES)
})

test('optional show descriptions round-trip without changing legacy objects or admitting markup',()=>{
  const data={version:1,name:'样例',scene:'fuji',description:'两幕烟花与湖面倒影',cues:[step]}
  assert.deepEqual(readScore(JSON.stringify(data),places),data)
  const {description,...legacy}=data
  assert.deepEqual(readScore(JSON.stringify(legacy),places),legacy)
  for(const description of ['<img>', '多行\n文本', '长'.repeat(161), 42, null]){
    assert.throws(()=>readScore(JSON.stringify({...data,description}),places),/description/)
  }
})
