import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readScore} from '../src/scoreJson.js'
import {festivals} from '../src/festivals.js'
import {score,selectScoreRows,scheduledAlive,createDirector,MAX_CUES} from '../src/director.js'
import {flightTime,lifetime,shellProfiles} from '../src/profiles.js'

// The musical/visual pace is measured on the actual visible bloom clock.
// Count occupied one-second bins (not artificially distinct centisecond cues).
const targets={
 letter:{period:60,peak:[26,30],kinds:12,bins:24,minCount:115},
 crossing:{period:180,peak:[26,30],kinds:16,bins:66,minCount:300},
 mirror:{period:300,peak:[26,30],kinds:16,bins:116,minCount:455},
 'new-year':{period:60,peak:[24,29],kinds:10,bins:18,minCount:65},
 starlight:{period:60,peak:[22,25],kinds:11,bins:29,minCount:55},
 aurora:{period:90,peak:[25,28],kinds:14,bins:38,minCount:90},
 'mountain-song':{period:120,peak:[27,30],kinds:17,bins:44,minCount:135}
}

for(const p of festivals.filter(p=>Object.hasOwn(targets,p.id)))test(p.id+' has richer, faster choreography while protecting the low-cap core',()=>{
 const {rows,peak,period}=score(p.cues)
 const target=targets[p.id]
 const places=new Map(festivals.map(f=>[f.scene,{id:f.scene,name:f.scene}]))
 const imported=readScore(readFileSync(new URL('../编排预览/'+p.name+'.json',import.meta.url),'utf8'),places)
 assert.deepEqual(imported.cues,p.cues)
 assert.equal(period,target.period)
 assert.ok(peak>=target.peak[0]&&peak<=target.peak[1],`${p.id}: peak ${peak}`)
 assert.ok(rows.length>=target.minCount&&rows.length<=MAX_CUES,'meaningful count within format limit')
 const kinds=new Set(rows.filter(r=>shellProfiles[r.kind].digit===undefined).map(r=>r.kind))
 assert.ok(kinds.size>=target.kinds,`only ${kinds.size} distinct non-digit flower types`)
 assert.ok(!kinds.has('jellyrise'),'retired flower not used')
 const bins=new Set(rows.map(r=>Math.floor(r.at+flightTime(r.kind)+1e-6)))
 assert.ok(bins.size>=target.bins,`only ${bins.size} active bloom seconds`)
 const mobile=selectScoreRows(rows,18)
 assert.equal(mobile.length,rows.length,"every authored cue retains its main bloom at 18")
 assert.deepEqual(new Set(mobile.map(r=>r.kind)),new Set(rows.map(r=>r.kind)),'mobile retains flower vocabulary')
 for(const r of mobile){
   const required=Math.max(1.05,shellProfiles[r.kind].split===undefined?0:shellProfiles[r.kind].split+.5,
     shellProfiles[r.kind].digit!==undefined||r.kind==='heart'?1.2:0)
   assert.ok(scheduledAlive(r,r.at+flightTime(r.kind)+required-.001),'protect visible bloom '+r.kind)
 }
 const times=[...new Set(rows.flatMap(r=>[r.at,r.at+lifetime(r.kind)]))]
 for(const t of times)assert.ok(mobile.filter(r=>scheduledAlive(r,t)).length<=18)
 assert.deepEqual(selectScoreRows(rows,32),rows,'desktop preserves the entire tail sequence')
 let saturated=0
 for(let t=0;t<period;t+=.1)
   if(rows.filter(r=>scheduledAlive(r,t)).length>=26)saturated++
 assert.ok(saturated*.1<=period*.25,'space for quieter sections')
 for(const cap of [18,32]){
   const d=createDirector(7);d.setLiveLimit(cap,0);assert.ok(d.play('score',p.cues))
   assert.equal(d.active(period-1).length,0,'quiet seam')
   assert.equal(d.cues().length,p.cues.length,'original cue data stays intact')
 }
})
