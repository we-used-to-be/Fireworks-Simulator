// Even coverage of the original sequence, including both endpoints.
export function sampleIndices(count,budget){
  const n=Math.min(count,budget)
  return Array.from({length:n},(_,i)=>n===1?Math.floor(count/2):Math.round(i*(count-1)/(n-1)))
}
// Keep total particle work approximately within the former 18-shell budget.
// Preserve the original meshes at ordinary densities.
export const particleDivisor=count=>Math.max(1,2**Math.ceil(Math.log2(Math.max(1,count/18))))

// A smooth pressure estimate is based solely on the authored time, not the
// previous rendered frame. Seeks and render exports therefore produce the
// same particle choices. The separate arrival guard applies to new shells,
// not already-visible blooms, avoiding an expensive full-density first draw.
const clamp01=x=>Math.max(0,Math.min(1,x))
const ramp=x=>{const s=clamp01(x);return s*s*(3-2*s)}
export const densityWeight=(sinceLaunch,remaining,fade=1)=>
  ramp(sinceLaunch/.4)*ramp(remaining/.4)*clamp01(fade)

export function particleRatio(pressure,shape,part,count,sinceLaunch){
  if(count<=18)return 1
  const arrivals=.8*count*(1-ramp(sinceLaunch/.4))
  const ratio=Math.min(1,18/Math.max(18,pressure,arrivals))
  if(part!=='flower')return ratio
  // Digits require at least one dot from every pair along the glyph;
  // a heart needs its contour AND sufficient interior sparkle.
  const floor=shape?.startsWith('digit')?.62:shape==='heart'?.66:
    shape==='ring'?.50:shape==='saturn'?.50:0
  return Math.max(ratio,floor)
}

// A diminishing density should not make a longer finale less luminous.
// Sublinear, capped compensation preserves local metering and highlight headroom.
export const lodExposureGain=ratio=>Math.min(2.2,1/Math.sqrt(Math.max(.01,ratio)))

// Progressive midpoint sampling. Each prefix fills the largest remaining
// intervals first, instead of recomputing a different sample for each count.
function midpointOrder(count){
  if(count<=1)return count?[0]:[]
  const order=[0,count-1],queue=[[0,count-1]]
  for(let i=0;i<queue.length;i++){
    const [a,b]=queue[i]
    if(b-a<2)continue
    const mid=Math.floor((a+b)/2)
    order.push(mid)
    queue.push([a,mid],[mid,b])
  }
  return order
}
export function progressiveParticleOrder(count,shape,part){
  if(part==='comet'&&count>1)return [count-1,...midpointOrder(count-1)]
  if(part==='secondary'&&shape==='goldcluster'&&count===384){
    // Every progressive prefix first represents distinct little crowns.
    // Then add the remaining petals in balanced passes across all 32.
    const groups=midpointOrder(32),order=[]
    for(let petal=0;petal<12;petal++)for(const group of groups)
      order.push(group*12+(petal===0?0:1+(petal-1+group*3)%11))
    return order
  }
  if(part==='flower'&&shape?.startsWith('digit')&&count%2===0){
    const pairs=midpointOrder(count/2)
    return [...pairs.map(i=>2*i+(i%2)),...pairs.map(i=>2*i+(1-i%2))]
  }
  if(part==='flower'&&shape==='heart'&&count>104){
    const contour=midpointOrder(104),inside=midpointOrder(count-104).map(i=>i+104),order=[]
    // The generator emits exactly 104 evenly spaced contour points first.
    // Give the outline two votes and the interior one, until all are covered.
    let i=0,j=0
    while(i<contour.length||j<inside.length){
      if(i<contour.length)order.push(contour[i++])
      if(i<contour.length)order.push(contour[i++])
      if(j<inside.length)order.push(inside[j++])
    }
    return order
  }
  return midpointOrder(count)
}
