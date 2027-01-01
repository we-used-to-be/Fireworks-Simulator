import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {festivals} from '../src/festivals.js'
import {acts} from '../src/repertoire.js'
import {readScore} from '../src/scoreJson.js'
import {score,selectScoreRows,scheduledAlive,scheduledFade,createDirector} from '../src/director.js'
import {flightTime,shellProfiles} from '../src/profiles.js'

const r16={
 letter:'95d5ca39ffbdc70f756aaab84d582730b299e103506988983ffa8915de44988a',
 crossing:'b5c66c801b3a44f987a48e0814ebe0181f3620d698b44e8448f55213cee1ff3b',
 mirror:'a9cc2e05582d1fe66578a4c1a54f250777789811c2c33955431f03dc3f7f8df9',
 'new-year':'da1b310a6323a7bd5d881b474f6e07c1b4181e78b356f4acf4955e8a06e1d0d5',
 starlight:'34b276b0cd20338eca0591fe9d2b3d1598aebb8cd7a32dde22f9cd1fbd884774',
 aurora:'a3682bb6cb89ad6f7ed1c605402ea79e5861e42229ef849b34c29f09985b113e',
 'mountain-song':'cc2383d0b2d822074ccf3b6fa2360df9580af0cc02c61a087e4172b8a3c7b285'
}
test('eighth preset preserves the seven R16 scores byte-for-byte',()=>{
 assert.equal(festivals.length,8)
 assert.deepEqual(festivals.slice(0,7).map(p=>p.id),Object.keys(r16))
 for(const p of festivals.slice(0,7))
   assert.equal(createHash('sha256').update(JSON.stringify(p.cues)).digest('hex'),r16[p.id],p.id)
 assert.equal(festivals.at(-1).id,'victoria-harbour')
 assert.ok(acts['victoria-harbour'].length>=4)
})
test('Victoria show uses the new gold cluster in multiple scenes and retains every 18-cap bloom core',()=>{
 const p=festivals.find(p=>p.id==='victoria-harbour')
 assert.ok(p)
 const {rows,peak,period}=score(p.cues)
 assert.equal(p.name,'维港星海');assert.equal(p.scene,'uyuni')
 assert.equal(rows.length,198)
 assert.ok(period>=96&&period<=99)
 assert.ok(peak>=24&&peak<=32)
 const newShells=rows.filter(r=>r.kind==='goldcluster')
 assert.ok(newShells.length>=10)
 assert.ok(newShells.at(-1).at-newShells[0].at>=30)
 assert.ok(rows.some(r=>r.kind==='mille'))
 const exact=readScore(readFileSync(new URL('../编排预览/维港星海.json',import.meta.url),'utf8'),new Map([[p.scene,{id:p.scene,name:'乌尤尼盐沼'}]]))
 const {id,...metadata}=p
 assert.deepEqual(exact,{version:1,...metadata})
 for(const cap of [18,32]){
  const selected=selectScoreRows(rows,cap)
  assert.equal(selected.length,rows.length)
  for(const r of selected){
   const duration=Math.max(1.05,shellProfiles[r.kind].split===undefined?0:shellProfiles[r.kind].split+.5)
   assert.ok(scheduledAlive(r,r.at+flightTime(r.kind)+duration-.01),r.kind)
   assert.ok(scheduledFade(r,r.at+flightTime(r.kind)+1)>.9)
  }
  assert.ok(rows.every(r=>selected.filter(x=>scheduledAlive(x,r.at)).length<=cap))
  if(cap===32)assert.deepEqual(selected,rows)
  const d=createDirector(123);d.setLiveLimit(cap,0);assert.ok(d.play('score',p.cues))
  assert.equal(d.active(period-1).length,0)
  assert.equal(d.cues().length,198)
 }
 // 16 vertically stacked frames; public UI's existing thumbnail player expects this.
 const image=readFileSync(new URL('../assets/previews/shows/victoria-harbour.webp',import.meta.url))
 assert.equal(image.subarray(0,4).toString(),'RIFF')
 assert.equal(image.subarray(8,12).toString(),'WEBP')
})
