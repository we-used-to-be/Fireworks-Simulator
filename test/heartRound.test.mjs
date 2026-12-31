import test from 'node:test'
import assert from 'node:assert/strict'
import {shellProfiles} from '../src/profiles.js'

test('heart bottom has a curved tip with a broader base just above its lowest point',()=>{
  const stars=shellProfiles.heart.generate()
  const boundary=stars.slice(0,104).map(s=>s.velocity)
  const bottom=Math.min(...boundary.map(v=>v[1]))
  const base=boundary.filter(v=>v[1]<bottom+4)
  const width=Math.max(...base.map(v=>v[0]))-Math.min(...base.map(v=>v[0]))
  assert.ok(width>=11,`tip width ${width.toFixed(2)} is too narrow`)
  assert.ok(bottom<=-32&&bottom>=-38,'rounding should preserve the heart proportions')
  assert.ok(Math.max(...boundary.map(v=>v[0]))>46)
  assert.ok(Math.max(...boundary.map(v=>v[1]))>41)
  assert.ok(Math.abs(boundary[0][1]-22.5)<.01,'original top cleft remains')
  assert.ok(stars.every(s=>s.fuel[3]===0&&Math.abs(s.velocity[2])<=.6))
  assert.ok(stars.length>240&&stars.length<=300)
})

// The lower flanks must be genuinely straight, not just visually similar.
test('heart lower flanks follow matching straight lines before the rounded cap',()=>{
  const boundary=shellProfiles.heart.generate().slice(0,104).map(s=>s.velocity)
  for(const sign of [-1,1]){
    const points=boundary.filter(([x,y])=>sign*x>=12&&sign*x<=31&&y<0)
      .sort((a,b)=>sign*(a[0]-b[0]))
    assert.ok(points.length>=7,'enough samples on each lower flank')
    const first=points[0],last=points.at(-1)
    const slope=(last[1]-first[1])/(last[0]-first[0])
    const error=Math.max(...points.map(v=>Math.abs(v[1]-first[1]-slope*(v[0]-first[0]))))
    assert.ok(error<.025,`flank bows by ${error.toFixed(3)} velocity units`)
  }
})