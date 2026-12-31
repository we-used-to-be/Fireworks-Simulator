// Launch raft at the wide foreground reach, measured from the frame bottom.
export const LI_WATER_LINE=.155

// Metres, seconds, Y up. +Z points towards the far shore.
export const SHOW = Object.freeze({
  seed: 0x4e1732, length: 30, lift: 2.05, burst: 5.12, gravity: 9.81,
  range: 218, height: 64, east: -16, eye: 1.27, horizon: 0.374,
  focal: 1.115, soundSpeed: 343, wind: 1.85, mirrorScale:.59
})

export function random(seed) {
  return () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296
}

// The director and sound events use wall time. Particle simulation, including
// the handoff at a secondary burst, must share this slower ember clock.
export function burnAge(seconds){
  const d=Math.max(0,seconds-.8)
  return seconds-.44*d*d/(d+.42)
}

// Shared by the shoreline, the smoke, the stars and the ambient wind bus.
export function breeze(t){
  return 1+.29*Math.sin(.41*t)+.19*Math.sin(.93*t)
}
// Analytic integral of breeze. A gust can push a wisp farther downstream,
// but a lull cannot pull old smoke back towards the launch site.
export function windTravel(t){
  return t+.29/.41*(1-Math.cos(.41*t))+.19/.93*(1-Math.cos(.93*t))
}
export function meanWind(t,age){
  return age<.001?breeze(t):(windTravel(t)-windTravel(t-age))/age
}
export function shoreWind(place){
  return Math.max(.58,Math.min(1.16,.64+.22*place.bed[3]))
}
export const delay = (height, x, distance=SHOW.range) =>
  Math.hypot(distance,height-SHOW.eye,x) / SHOW.soundSpeed

export const EVENTS = Object.freeze([
  {key:'lift', at: SHOW.lift + delay(0,SHOW.east-5,SHOW.range+2)},
  {key:'bloom', at: SHOW.burst + delay(SHOW.height,SHOW.east)}
])

export function clock(seed=SHOW.seed) {
  let elapsed=0, epoch=null, running=true, serial=0
  const read=now=>elapsed+(running && epoch!==null?Math.max(0,now-epoch):0)
  return {
    seed,
    get running(){return running},
    get serial(){return serial},
    start(now){if(epoch===null)epoch=now},
    read,
    stop(now){elapsed=read(now);running=false},
    resume(now){if(!running){epoch=now;running=true}},
    seek(now,position){elapsed=position;epoch=now;serial++},
    replay(now){elapsed=0;epoch=now;running=true;serial++}
  }
}

export function eventsBetween(from,to) {
  const out=[]
  for(let lap=Math.floor(from/SHOW.length);lap<=Math.floor(to/SHOW.length);lap++)
    for(const event of EVENTS){
      const t=event.at+lap*SHOW.length
      if(t>=from&&t<to)out.push({...event,t})
    }
  return out
}

// Independent CPU reference for the mirror and timing checks.
export function project([x,y,z], w,h, mirrored=false){
  const f=SHOW.focal*Math.min(h,w/1.03)
  return [w/2+f*x/z,(1-SHOW.horizon)*h-f*((mirrored?-y:y)-SHOW.eye)/z]
}

export function starPosition([vx,vy,vz,k],t){
  const f=-Math.expm1(-k*t)/k
  return [SHOW.east+vx*f+SHOW.wind*(t-f),
    SHOW.height+vy*f-SHOW.gravity*(t-f)/k,SHOW.range+vz*f]
}

export function chrysanthemum(){
  const rand=random(SHOW.seed), stars=[]
  function make(count, speed, layer){
    for(let i=0;i<count;i++){
      const z=2*(i+rand())/count-1, v=Math.sqrt(1-z*z)
      const a=i*2.399963+rand()*.145, k=.89+rand()*.26
      const s=speed*(.855+rand()*.245+.04*Math.cos(a*8))
      const life=(layer===2?.94:layer===1?2.09:2.78)*(.82+.35*rand())
      stars.push({
        velocity:[s*v*Math.cos(a),s*v*Math.sin(a),s*z,k],
        fuel:[life, rand()*.046, rand(),layer],
        grain:[rand(),rand(),rand(),rand()]
      })
    }
  }
  make(396,53,0) // canopy
  make(126,30,1) // inner pistil
  make(74,17,2)  // last sparks at the core
  return stars
}

