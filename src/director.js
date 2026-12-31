import {SHOW,LI_WATER_LINE,delay,random} from './show.js'
import {flightTime,shellProfiles,defaultKind,isSupported,lifetime,appearance,riseTimes} from './profiles.js'
import {MAX_LIVE,MAX_CUES,styling,currentKind} from './format.js'

import {automatic} from './automatic.js'
const MAX_SLOT=11
// Scheduling is independent of Three.js, the UI and the audio device.
export {MAX_LIVE,MAX_CUES}
export const ASCENT=SHOW.burst-SHOW.lift
export const SLOT=9.5
export const DRAFT_KEY='afterglow.score.v1'
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
export function aim(x,y){
  return {x:clamp(x,.09,.91),y:clamp(y,.16,.48)}
}
export function cue(x,y,gap=2,kind=defaultKind){
  return {...aim(x,y),gap,kind}
}

export function decodeDraft(raw){
  const data=JSON.parse(raw)
  if(data?.version!==1||!Array.isArray(data.cues)||data.cues.length>MAX_CUES)
    throw Error('无法读取这份编排')
  return data.cues.map(({x,y,gap,kind,...style})=>{
    kind=currentKind(kind)
    if(!isSupported(kind)||![x,y,gap].every(Number.isFinite)||gap<0||gap>15)
      throw Error('编排中有无法识别的内容')
    return {...aim(x,y),gap,kind,...styling(style)}
  })
}

export function score(cues){
  let at=0, conflict=-1, peak=0
  const rows=cues.map((c,i)=>{
    at=Math.round(100*(at+c.gap))/100
    return {...c,kind:currentKind(c.kind),at,phase:(i+1)*2.39996}
  })
  let end=0
  let expires=[]
  rows.forEach((row,i)=>{
    expires=expires.filter(t=>t>row.at+1e-6)
    if(conflict<0&&expires.length>=MAX_LIVE)conflict=i
    const until=row.at+lifetime(row.kind)
    expires.push(until)
    peak=Math.max(peak,expires.length)
    end=Math.max(end,until)
  })
  return {rows,conflict,period:end+2,peak}
}

export {burnAge} from './show.js'

// Keep authored cue positions intact. Fit aerial bursts into the open sky
// and launch low shells over the wide reach just downstream of the bend.
export function riverAim(row,aspect,group=1){
  const profile=shellProfiles[row.kind??defaultKind]
  const low=profile.low
  const ring=profile.shape==='saturn'
  const x=row.original ? .45 : row.x, y=row.original ? .30 : row.y
  const width=Math.min(low ? .85 : 1,(low ? .87 : 1.56)/aspect)
  const offset=(x-.5)*width/(low ? 1 : 1+.8*(x-.5)**2)
  const side=Math.min(1,Math.abs(x-.5)/(low ? .355 : .30))
  // Leave room for the inclined rings and the nearer, narrowing banks.
  const spread=low ? (1.26-y)*.86 : .68+1.36*y
  const limit=low ? .74-.355*side : ring ? 1.18-.43*side : 1.18-.31*side
  const dense=clamp((group-1)/4,0,1)
  const focal=SHOW.focal*Math.min(1,aspect/1.03)
  const cap=low ? .74-.22*dense : ring ? 1.14-.5*dense : 1.18-.2*dense
  const ceiling=ring ? .35-.18*side : .295-.045*side
  const top=low ? 1-LI_WATER_LINE : Math.min((ring ? .20 : .16)+.55*y,ceiling)
  // The near half of a spherical shell projects beyond its centre plane.
  const reach=ring ? .17 : profile.shape==='peony'||profile.shape==='brocade' ? .26 : .23
  const scale=Math.min(spread*(row.power??1),limit,cap,aspect*width/focal*(low ? .92 : .8),
    (top-.012)/(reach*focal))
  return {x:.5+offset+(low ? .017 : 0),y:top,scale}
}
export function placement(row,aspect,liRiver=false,group=1){
  if(row.original&&!liRiver)return {east:SHOW.east,height:SHOW.height,scale:1}
  const focal=SHOW.focal*Math.min(1,aspect/1.03)
  if(shellProfiles[row.kind]?.digit!==undefined){
    // Keep a row of independently authored digits aligned and equally sized.
    // Aspect/edge limits avoid clipping without shrinking the inner digits differently.
    const water=liRiver?LI_WATER_LINE:SHOW.horizon
    const east=(row.x-.5)*aspect*SHOW.range/focal
    const height=(1-water-row.y)*SHOW.range/focal+SHOW.eye
    const room=Math.min(row.y-.018,1-water-row.y-.012,aspect*Math.min(row.x,1-row.x)-.012)
    const scale=Math.min(.83,aspect*.44,room/(.25*focal))* (row.power??1)
    return {east,height,scale:Math.min(scale,room/(.25*focal),1.12)}
  }
  if(liRiver){
    const {x,y,scale}=riverAim(row,aspect,group)
    const east=(x-.5)*aspect*SHOW.range/focal
    const height=Math.max(2.6,(1-LI_WATER_LINE-y)*SHOW.range/focal+SHOW.eye)
    return {east,height,scale}
  }
  const east=(row.x-.5)*aspect*SHOW.range/focal
  const height=(1-SHOW.horizon-row.y)*SHOW.range/focal+SHOW.eye
  const room=Math.min(row.y-.018,1-SHOW.horizon-row.y-.012,
    aspect*Math.min(row.x,1-row.x)-.012)
  const scale=clamp(room/(.32*focal*(1+Math.abs(east)/SHOW.range*.38)),.24,.93)
  const profile=shellProfiles[row.kind]
  const low=profile?.low
  if(profile?.shape==='jellyrise'){
    // The selected height aims the rising swarm. Its feet stay on the shore.
    const reach=(1-SHOW.horizon-row.y)*SHOW.range/focal
    const side=aspect*Math.min(row.x,1-row.x)*SHOW.range/focal
    return {east,height:2.6,scale:clamp(Math.min(side/56,reach/68*(row.power??1)),.34,1.44)}
  }
  if(profile?.shape==='supernova'){
    const limit=room/(.396*focal*(1+Math.abs(east)/SHOW.range*.42))
    return {east,height,scale:clamp(Math.min(scale*(row.power??1),limit),.20,1.1)}
  }
  // Low effects are anchored to the water. The vertical gesture controls spread.
  const radius=low?Math.min(.98,aspect*Math.min(row.x,1-row.x)*2.8,1.26-row.y):scale
  return {east,height:low?2.6:height,scale:Math.min(radius*(row.power??1),1.18)}
}

const alive=(r,t)=>r.at<=t&&t-r.at<lifetime(r.kind)-1e-6
// score() and automatic() produce monotone cue times. Search the actual
// translated time (not a subtracted approximation) for exact loop boundaries.
export function firstCueAtOrAfter(rows,time,origin,lapOffset){
  let lo=0,hi=rows.length
  while(lo<hi){
    const mid=(lo+hi)>>>1
    if(origin+rows[mid].at+lapOffset<time)lo=mid+1
    else hi=mid
  }
  return lo
}
export function createDirector(seed=Math.random()*4294967296){
  const rng=random(seed)
  let showSeed,visualLap,visuals,origin=0
  let mode='auto',manual=[],serial=0,aspect=16/9,tempo,surface,liRiver=false
  const held=new Map(),skipped=new Set()
  let program={rows:[],period:SHOW.length}
  const auto={original:true,phase:0,at:SHOW.lift,kind:defaultKind}
  function reset(){
    origin=0;manual=[];held.clear();skipped.clear();serial=0
    showSeed=(rng()*4294967296)^0x76e98b13
    visualLap=undefined
  }
  // Each loop gets its own palette and smoke. Seeking and audio lookahead
  // must never resample an airborne shell or change subsequent cues.
  function look(row){
    if(!row.planned)return row.look
    if(row.lap!==visualLap){
      visualLap=row.lap
      const draw=random(showSeed+Math.imul(visualLap,0x9e3779b9))
      visuals=program.rows.map(c=>appearance(c.kind,draw))
    }
    return visuals[row.index]
  }
  function play(next,cues=[]){
    if(!['auto','free','score'].includes(next)||cues.length>MAX_CUES)return false
    if(cues.some(c=>!isSupported(currentKind(c.kind))))return false
    const plan=score(cues)
    if(next==='score'&&(!plan.rows.length||plan.conflict>=0))return false
    reset()
    mode=next
    program=next==='score'?plan:next==='auto'&&tempo?automatic(tempo):{rows:next==='auto'?[auto]:[],period:SHOW.length}
    return true
  }
  // Keep the show clock and already scheduled sounds running during a handover.
  function transition(next,t){
    const carry=active(t).map(({planned,...shot})=>shot)
    play(next)
    manual=carry
    origin=Math.max(t,...carry.map(r=>r.at+lifetime(r.kind)))
  }
  play('auto')
  function between(start,end){
    const rows=manual.filter(r=>r.at>=start&&r.at<end)
    const {period}=program
    for(let i=Math.max(0,Math.floor((start-origin)/period));i<=Math.floor((end-origin)/period);i++){
      const lapOffset=i*period,source=program.rows
      for(let index=firstCueAtOrAfter(source,start,origin,lapOffset);index<source.length;index++){
        const row=source[index],at=origin+row.at+lapOffset
        if(at>=end)break
        if(skipped.has(at))continue
        const shot={...row,at,planned:true,lap:i,index}
        // Preserve authored points. Only reframe the automatic show.
        if(held.get(index)?.at===at)Object.assign(shot,held.get(index))
        else if(mode==='auto'&&!row.original){
          if(surface==='lake'&&shot.x<.46)shot.x=.49+shot.x*.14
          if(surface==='river'&&!liRiver)shot.x=.5+(shot.x-.5)*.66
          if(surface==='salt')shot.y=.32+shot.y*.24
        }
        rows.push(shot)
      }
    }
    return rows.sort((a,b)=>a.at-b.at)
  }
  function active(t){
    const rows=between(t-MAX_SLOT,t+.000001)
    return rows.filter(r=>alive(r,t)).map(r=>{
      // Count the launch group before filtering expired petals, so a longer
      // lived bloom never changes size when its neighbours burn out.
      const group=liRiver ? rows.filter(s=>s.at===r.at&&flightTime(s.kind)===flightTime(r.kind)).length : 1
      return {...r,...placement(r,aspect,liRiver,group),look:look(r),age:t-r.at-flightTime(r.kind)}
    })
  }
  function add(point,t){
    const kind=currentKind(point.kind??defaultKind)
    if(!isSupported(kind))return 'invalid'
    manual=manual.filter(r=>alive(r,t))
    for(const at of skipped)if(at<t-MAX_SLOT)skipped.delete(at)
    const around=between(t-MAX_SLOT,t+lifetime(kind)-1e-6)
    const omit=[]
    for(const time of [t,...around.filter(r=>r.at>t).map(r=>r.at)]){
      const live=around.filter(r=>alive(r,time))
      if(mode==='auto'&&time>t){
        if(time-t<=6||live.length>=MAX_LIVE)omit.push(time)
      }else if(live.length>=MAX_LIVE)return time>t?'reserved':'full'
    }
    omit.forEach(at=>skipped.add(at))
    manual.push({...cue(point.x,point.y,0,kind),...styling(point),at:t,phase:++serial*2.39996,look:appearance(kind,rng)})
    return 'ok'
  }
  function sounds(from,to,accept){
    // The last rise still shares the gain of its original chord, including
    // aerial shells launched 3.07 seconds before the first rise.
    const candidates=between(from-MAX_SLOT,to+.46)
    const rows=accept?candidates.filter(accept):candidates
    const events=[]
    for(const row of rows){
      const {east,height}=placement(row,aspect,liRiver)
      const launchEast=liRiver ? east*.22 : east-5
      const pan=clamp(east/SHOW.range,-.85,.85)
      const profile=shellProfiles[row.kind],burst=row.at+flightTime(row.kind)
      function emit(key,when,travel){
        const t=when+travel
        if(t<from||t>=to)return
        // A shoreline effect can burst at the same instant as a shell fired earlier.
        const lift=key==='lift'
        const group=rows.filter(other=>lift
          ?flightTime(other.kind)>0&&Math.abs(other.at-row.at)<.46
          :Math.abs(other.at+flightTime(other.kind)-burst)<.46).length
        events.push({key,t,pan:lift?clamp(launchEast/SHOW.range,-.85,.85):pan,group,kind:row.kind,power:row.power??1,distance:travel*SHOW.soundSpeed,
          seed:Math.round((row.phase+row.at+(key==='rise'?when-burst:0))*10000)})
      }
      if(!profile.low)emit('lift',row.at,delay(0,launchEast,SHOW.range+2))
      emit('bloom',burst,delay(height,east))
      if(profile.shape==='jellyrise')for(const start of riseTimes)if(start>0)emit('rise',burst+start,delay(height,east))
      if(profile.split)emit('split',burst+profile.split,delay(height,east))
    }
    return events.sort((a,b)=>a.t-b.t)
  }
  function switchSurface(value,t,id){
    const live=mode==='auto'?between(t-MAX_SLOT,t+.000001):[]
    held.clear()
    for(const r of live)if(r.planned&&!r.original)held.set(r.index,{x:r.x,y:r.y,at:r.at})
    surface=value
    liRiver=false
  }
  return {
    get period(){return program.period},
    // No manual additions, derived timing fields, render state or playlist.
    cues(){return mode==='score'?program.rows.map(({at,phase,...cue})=>cue):[]},
    clearInserts(){manual=[]},
    transition,surface:switchSurface,tempo(value){tempo=value;if(mode==='auto')play('auto')},play,reset,add,active,sounds,get mode(){return mode},
    resize(w,h){aspect=w/h}}
}
