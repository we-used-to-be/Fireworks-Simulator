import {random} from './show.js'

// Tone, transient level, tail envelope (seconds), scatter start and span.
export const timbre={
  chrysanthemum:[.68,.27,1.21,.29,1.54],peony:[.87,.42,.47,.15,.41],
  willow:[.32,.11,1.85,.52,2.6],ring:[.81,.13,.58,.21,.52],
  cascade:[.54,.09,1.31,.25,2.12],saturn:[.47,.18,1.32,.3,1.28],heart:[.76,.21,.8,.32,.98],
  waterburst:[.4,.29,.92,.19,1.13],mille:[.75,.17,.85,.83,.62],
  cross:[.83,.34,.64,.78,.23],shifting:[.61,.26,1.13,.38,1.35],
  bees:[.85,.12,.53,.45,1.29],fan:[.53,.19,.72,.09,.83],
  brocade:[.27,.14,2.17,.73,2.62],
  ...Object.fromEntries(Array.from({length:10},(_,digit)=>['digit'+digit,[.68,.21,.95,.28,1.12]])),
  goldwillow:[.41,.11,1.55,.42,1.65],doublepeony:[.77,.23,.82,.26,1.3],silverrain:[.69,.12,1.19,.44,1.75],
  jellyrise:[.66,.09,.35,.12,.33],supernova:[.39,.22,1.69,1.42,1.87],
  goldcluster:[.73,.14,.64,.88,1.48]
}
// Early reflections (delay, gain, pan) and diffuse return level.
export const echoes={
  reeds:[.52,[.255,.14,.64],[.432,.071,-.77]],
  lake:[.63,[.37,.13,-.54],[.67,.064,.37]],
  salt:[.13,[.54,.039,.12]],
  alpine:[.72,[.42,.12,.67],[.76,.078,-.57]],
  river:[.86,[.19,.16,-.68],[.36,.12,.76],[.62,.065,-.46]],
  harbor:[.47,[.30,.095,-.52],[.56,.063,.72]],
  dry:[.21,[.25,.057,-.31]]
}

// Surface geometry and room acoustics are independent. Use the surface
// response for imported plates, with specific returns for the four vistas.
const shores=new Map([
  ['matheson',[.58,[.29,.095,.58],[.53,.068,-.66]]],
  ['crater-lake',[.73,[.43,.12,-.56],[.71,.073,.74],[.92,.038,-.36]]],
  ['lofoten',[.82,[.24,.14,.72],[.49,.09,-.80],[.78,.057,.54]]],
  ['cabo-roca',[.29,[.31,.085,-.72],[.72,.033,.27]]]
])
export const roomResponse=place=>shores.get(place.id)??echoes[place.surface]??echoes.reeds

// Derive three variations per shape from the licensed mono recording, on demand.
export function burstBank(ctx,clip){
  const cache=new Map()
  return (shape,variant)=>{
    const key=shape+variant
    if(cache.has(key))return cache.get(key)
    const [tone,,decay]=timbre[shape]
    const buffer=ctx.createBuffer(1,clip.length,clip.sampleRate)
    const input=clip.getChannelData(0),out=buffer.getChannelData(0)
    const alpha=1-Math.pow(1-tone,48000/clip.sampleRate*(.83+variant*.17))
    let low=0
    for(let i=0;i<input.length;i++){
      low+=alpha*(input[i]-low)
      out[i]=low*Math.exp(-i/(clip.sampleRate*decay))
    }
    cache.set(key,buffer)
    return buffer
  }
}


// Original procedural non-musical effect: a restrained distant launch puff.
// One short thud plus a band-limited air tail; no hard transient or squeal.
export function launchSample(sampleRate,variant=0){
  const out=new Float32Array(Math.floor(sampleRate*.45))
  const rng=random(38171+variant*193)
  let low=0,mid=0
  const alpha=1-Math.exp(-2*Math.PI*(160+variant*16)/sampleRate)
  const beta=1-Math.exp(-2*Math.PI*760/sampleRate)
  for(let i=0;i<out.length;i++){
    const t=i/sampleRate,n=rng()*2-1
    low+=alpha*(n-low);mid+=beta*(n-mid)
    const attack=1-Math.exp(-t*180)
    const thud=Math.sin(2*Math.PI*(90*t-39*t*t))*.14*Math.exp(-t*24)
    const air=(mid-low)*.38*Math.exp(-t*12)
    const end=Math.min(1,(.45-t)/.04)
    out[i]=(thud+low*.6*Math.exp(-t*17)+air)*attack*Math.max(0,end)
  }
  return out
}


// Original non-musical digital textures for the three natural effects: filtered
// noise, each with a continuous onset and release. No recorded or pitched
// melody, no external asset, and no impact on existing effects.
const ornamentTextures={
  goldwillow:[1.32,390,1530,419],
  doublepeony:[.65,820,2150,193],
  silverrain:[.88,950,2870,271],
  jellyrise:[.37,880,2600,521],supernova:[1.4,630,2740,684],goldcluster:[1.08,1050,2830,713]
}
export function ornamentSparkSample(sampleRate,shape){
  if(!Object.hasOwn(ornamentTextures,shape))return null
  const [duration,cutLow,cutHigh,seed]=ornamentTextures[shape]
  const out=new Float32Array(Math.floor(sampleRate*duration))
  const randomValue=random(6381+seed)
  const alpha=1-Math.exp(-2*Math.PI*cutLow/sampleRate)
  const beta=1-Math.exp(-2*Math.PI*cutHigh/sampleRate)
  let low=0,high=0
  for(let i=0;i<out.length;i++){
    const t=i/sampleRate,n=randomValue()*2-1
    low+=alpha*(n-low);high+=beta*(n-high)
    const attack=1-Math.exp(-t*26),release=Math.pow(Math.max(0,1-t/duration),1.55)
    // Irregular soft modulation breaks up the texture without a tone.
    const ripple=.72+.18*Math.sin(t*(shape==='silverrain'?43:28)+seed)+.10*Math.sin(t*18+seed*.2)
    out[i]=(high-low)*.26*attack*release*ripple
  }
  return out
}
