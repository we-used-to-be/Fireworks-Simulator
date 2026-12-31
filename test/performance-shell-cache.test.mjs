import test from 'node:test'
import assert from 'node:assert/strict'
import {registerFlower,shellProfiles} from '../src/profiles.js'
import {fireworks} from '../src/fire.js'
import {readFile} from 'node:fs/promises'

test('registered aliases keep individual colors and tails but share the canonical deterministic generator',()=>{
  const id='perf-goldwillow-alias'
  registerFlower({id,name:'别名金色锦柳',shape:'lotus',tint:[.2,.8,.6],tail:.42})
  const alias=shellProfiles[id],base=shellProfiles.goldwillow
  assert.notDeepEqual(alias.tint,base.tint);assert.notEqual(alias.tail,base.tail)
  assert.equal(alias.generate,base.generate)
  assert.deepEqual(alias.generate(),base.generate())
  assert.notEqual(alias.generate,shellProfiles.doublepeony.generate)
})

test('shell cache shares actual Three geometry only for identical generator and rendering topology, disposing each once',async()=>{
  const path='src/shellCache.js'
  assert.ok((await readFile(path,'utf8').catch(()=>'')), 'shell cache module is absent')
  const {shellCache}=await import('../src/shellCache.js')
  const base=shellProfiles.goldwillow,alias=shellProfiles['perf-goldwillow-alias']
  let made=0,disposed=0
  const cache=shellCache(profile=>{
    made++
    const shell=fireworks({},profile)
    for(const mesh of [shell.flower,shell.comet])if(mesh){mesh.geometry.addEventListener('dispose',()=>disposed++);mesh.material.addEventListener('dispose',()=>disposed++)}
    return shell
  })
  const a=cache.resolve(base),b=cache.resolve(alias)
  assert.equal(a,b);assert.equal(a.flower.geometry,b.flower.geometry)
  assert.equal(made,1)
  // All geometry-affecting inputs participate; hypothetical alternate generators
  // cannot reuse cached data just because they claim the same shape name.
  const alternate=cache.resolve({...base,generate:()=>base.generate().slice(0,10)})
  const changedTopology=cache.resolve({...base,shape:'doublepeony'})
  const atWater=cache.resolve({...base,low:true})
  assert.notEqual(alternate,a);assert.notEqual(changedTopology,a);assert.notEqual(atWater,a)
  assert.equal(alternate.flower.geometry.instanceCount,10);assert.equal(atWater.comet,null)
  assert.equal(made,4)
  cache.dispose();assert.equal(disposed,14);cache.dispose();assert.equal(disposed,14)
})
