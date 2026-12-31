import test from 'node:test'
import assert from 'node:assert/strict'
import {dimensions,captionAlpha,standalone,presentation} from '../src/presentation.js'
import {moviePages} from '../src/movie.js'
import {renderSize} from '../src/adaptive.js'
import {createDirector} from '../src/director.js'
import {festivals} from '../src/festivals.js'
import {builtInSceneIds} from '../src/sceneCatalog.js'

const places=new Set(builtInSceneIds)
const settings={version:1,mode:'auto',scene:'uyuni',tempo:'calm',title:' 月下 ',date:'2027.01.01',credit:'小舟'}
test('exact native output pixels for all formats regardless of the viewport',()=>{
  for(const [format,w,h] of [['landscape',1920,1080],['portrait',1080,1920],['square',1080,1080]]){
    for(const scale of [1,2]){
      const {width,height}=dimensions(format,String(1080*scale))
      assert.deepEqual([width,height],[w*scale,h*scale])
      assert.deepEqual(renderSize(width,height,'export',4096),{w:width,h:height,detail:true})
    }
  }
  assert.equal(renderSize(3840,2160,'export',2048).w,2048)
  assert.deepEqual(captionAlpha(0,5),[1,0])
  assert.deepEqual(captionAlpha(2.5,5),[0,0])
  assert.deepEqual(captionAlpha(29.9,30),[0,1])
})
test('all shows can travel in the standard v1 format without temporary additions or runtime fields',()=>{
  const player=createDirector(30)
  for(const p of festivals){
    assert.ok(player.play('score',p.cues))
    player.add({x:.4,y:.3},player.period-.01)
    const cues=player.cues()
    const output=presentation({...settings,...p,mode:'score',cues,privateNote:'private'},places)
    assert.equal(output.name,p.name)
    assert.equal(output.title,'月下')
    assert.equal(output.privateNote,undefined)
    assert.equal(output.tempo,undefined)
    assert.deepEqual(output.cues,cues)
    assert.equal(output.cues.length,p.cues.length)
    assert.ok(output.cues.every(c=>!('at' in c||'phase' in c)))
    cues[0].x=0
    assert.notEqual(player.cues()[0].x,0)
  }
  assert.throws(()=>presentation({...settings,scene:'custom'},new Set(['custom'])))
  assert.throws(()=>presentation({...settings,mode:'score',cues:[]},places))
  assert.throws(()=>presentation({...settings,tempo:'unknown'},places))
  assert.throws(()=>presentation({...settings,mode:'free'},places))
  assert.equal(presentation({...settings,cues:['private']},places).cues,undefined)
})
test('standalone output treats user text as JSON even across a closing script tag',async()=>{
  const attack='</script><img src=x>&$&'
  const payload=presentation({...settings,title:attack},places)
  const template='<script id="presentation" type="application/json">null</script><script>/* BUNDLE */</script>'
  const result=await standalone(template,'const ok=true',payload).text()
  assert.equal(result.includes('<img'),false)
  assert.equal(result.split('</script>').length,3)
  assert.ok(result.endsWith('<script>const ok=true</script>'))
  assert.deepEqual(JSON.parse(result.match(/application\/json">(.+?)<\/script>/)[1]),payload)
})
test('seekable WebM output can backpatch headers, including a page boundary',async()=>{
  const pages=moviePages(5)
  const source=Uint8Array.from({length:12},(_,i)=>i)
  pages.write(source,0)
  source.fill(40)
  pages.write(Uint8Array.of(20,21,22),4)
  pages.write(Uint8Array.of(30,31,32,33),11)
  assert.equal(pages.file().type,'video/webm')
  assert.deepEqual([...new Uint8Array(await pages.file().arrayBuffer())],[0,1,2,3,20,21,22,7,8,9,10,30,31,32,33])
})
