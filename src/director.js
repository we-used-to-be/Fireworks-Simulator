import {SHOW,LI_WATER_LINE,delay,random} from './show.js'
import {flightTime,shellProfiles,defaultKind,isSupported,lifetime,appearance,riseTimes} from './profiles.js'
import {MAX_LIVE,MAX_CUES,styling,currentKind,liveLimit} from './format.js'

import {automatic} from './automatic.js'
import {sampleIndices} from './density.js'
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

export function score(cues,limit=MAX_CUES){
  let at=0, conflict=-1, peak=0
  const rows=cues.map((c,i)=>{
    at=Math.round(100*(at+c.gap))/100
    return {...c,kind:currentKind(c.kind),at,phase:(i+1)*2.39996}
  })
  let end=0
  let expires=[]
  rows.forEach((row,i)=>{
    expires=expires.filter(t=>t>row.at+1e-6)
    if(conflict<0&&expires.length>=limit)conflict=i
    const until=row.at+lifetime(row.kind)
    expires.push(until)
    peak=Math.max(peak,expires.length)
    end=Math.max(end,until)
  })
  return {rows,conflict,period:end+2,peak}
}

// A score's occupancy is independent of its authored duration. Retirement is
// planned before playback, so seeking and rendering use the same timeline.
const EPS=1e-6, WAVE_SPAN=.12, TAIL_FADE=.45
const isDigit=row=>shellProfiles[row.kind]?.digit!==undefined
const endOf=row=>Math.min(row.at+lifetime(row.kind),row.retireAt??Infinity)
export const scheduledAlive=(r,t)=>r.at<=t&&t<endOf(r)-EPS
export function scheduledFade(row,t){
  if(row.retireAt===undefined)return 1
  const u=clamp((row.retireAt-t)/TAIL_FADE,0,1)
  return u*u*(3-2*u)
}
function early(row,t){return t<row.at+flightTime(row.kind)+.45}
function retirementOrder(a,b,t){
  // Preserve the opening of a bloom before its tail. Keep complete digit
  // groups whenever an ordinary shell can make room, and retain earlier
  // rising shells rather than restarting the whole sky on every salvo.
  const ea=early(a,t),eb=early(b,t)
  return Number(ea)-Number(eb)||Number(isDigit(a))-Number(isDigit(b))||
    (ea?b.at-a.at:a.at-b.at)||a.phase-b.phase
}
function chordGroups(rows){
  const groups=[]
  // All digits at one authored launch belong to the same semantic
  // tableau, even if the author inserted ordinary fireworks between them.
  const digits=new Map()
  for(const row of rows){
    if(isDigit(row)){
      let group=digits.get(row.at)
      if(!group){group={rows:[],digit:true};digits.set(row.at,group);groups.push(group)}
      group.rows.push(row)
    }else groups.push({rows:[row],digit:false})
  }
  return groups
}
function fitsUnchanged(rows,limit){
  let expires=[]
  for(const r of rows){
    expires=expires.filter(t=>t>r.at+EPS)
    if(expires.length>=limit)return false
    expires.push(endOf(r))
  }
  return true
}
// Stable, progressively space-filling order. Start with both framing
// edges and the centre, then insert samples between already represented
// positions. This also spreads representative waves through dense time bands.
function spreadOrder(rows){
  const chosen=new Set(),out=[]
  for(let n=1;n<rows.length*2;n*=2)
    for(const i of sampleIndices(rows.length,n))
      if(!chosen.has(i)){chosen.add(i);out.push(rows[i])}
  return out
}
function coreEnd(group){
  const end=Math.max(...group.rows.map(r=>{
    const p=shellProfiles[r.kind]
    // Give the actual bloom time to open, including split effects and
    // recognizable glyphs. Retirement may then begin a 0.45s fade.
    const visible=Math.max(isDigit(r)||p.shape==='heart'?1.2:1.05,
      p.split===undefined?0:p.split+.5,p.shape==='jellyrise'?2.6:0)
    return Math.min(endOf(r),r.at+flightTime(r.kind)+visible+TAIL_FADE)
  }))
  return end
}
export function selectScoreRows(rows,limit){
  // A show that fits at its natural lifetimes is unchanged, not resampled.
  if(fitsUnchanged(rows,limit))return rows
  const waves=[],groups=[]
  for(let i=0;i<rows.length;){
    const anchor=rows[i].at
    let j=i+1
    while(j<rows.length&&rows[j].at<=anchor+WAVE_SPAN+EPS)j++
    const chord=chordGroups(rows.slice(i,j))
    const wave={groups:chord,represented:false,cursor:0}
    const ordinary=chord.filter(g=>!g.digit).sort((a,b)=>a.rows[0].x-b.rows[0].x||a.rows[0].y-b.rows[0].y||a.rows[0].phase-b.rows[0].phase)
    wave.normal=spreadOrder(ordinary)
    waves.push(wave)
    for(const g of chord){g.wave=wave;g.at=g.rows[0].at;g.coreEnd=coreEnd(g);groups.push(g)}
    i=j
  }
  // Reserve the *entire* ascent and visible-bloom interval before admitting
  // a shell. Otherwise consecutive crowded waves launch then vanish before
  // bursting. Since the authored score is bounded, coordinate compression
  // gives a small deterministic occupancy array for all protected intervals.
  const times=[...new Set(groups.flatMap(g=>[g.at,g.coreEnd]))].sort((a,b)=>a-b)
  const positions=new Map(times.map((t,i)=>[t,i]))
  const occupied=new Uint16Array(times.length)
  const admitted=[]
  function admit(g){
    const begin=positions.get(g.at),end=positions.get(g.coreEnd),n=g.rows.length
    for(let i=begin;i<end;i++)if(occupied[i]+n>limit)return false
    for(let i=begin;i<end;i++)occupied[i]+=n
    admitted.push(g);g.wave.represented=true
    return true
  }
  // Atomic priority groups first. If two complete glyphs physically cannot
  // both fit within the protected interval, skip a whole group, never a digit.
  for(const g of groups.filter(g=>g.digit))admit(g)
  const order=spreadOrder(waves)
  function take(wave){
    while(wave.cursor<wave.normal.length)
      if(admit(wave.normal[wave.cursor++]))return true
    return false
  }
  // Give every distinct wave a real bloom when feasible before filling
  // extra slots. A space-filling time order also avoids concentrating an
  // impossible number of overlapping beats entirely at the start.
  for(const wave of order)if(!wave.represented)take(wave)
  for(let more=true;more;){
    more=false
    for(const wave of order)if(take(wave))more=true
  }
  admitted.sort((a,b)=>a.at-b.at||a.rows[0].phase-b.rows[0].phase)
  const result=[],active=[]
  function prune(t){
    for(let i=active.length-1;i>=0;i--)
      if(!active[i].rows.some(r=>scheduledAlive(r,t)))active.splice(i,1)
  }
  const load=t=>active.reduce((n,g)=>n+g.rows.filter(r=>scheduledAlive(r,t)).length,0)
  for(const g of admitted){
    const t=g.at
    prune(t)
    let need=g.rows.length+load(t)-limit
    if(need>0){
      // Only reclaim *finished bloom cores*—the protected reservation above
      // guarantees enough room. The retiring tail fades before the new lift.
      const old=active.filter(other=>other.coreEnd<=t+EPS)
        .sort((a,b)=>retirementOrder(a.rows[0],b.rows[0],t))
      for(const other of old){
        if(need<=0)break
        need-=other.rows.filter(r=>scheduledAlive(r,t)).length
        for(const r of other.rows)r.retireAt=Math.min(endOf(r),t)
      }
      prune(t)
    }
    const copy=g.rows.map(r=>({...r}))
    result.push(...copy);active.push({rows:copy,coreEnd:g.coreEnd})
  }
  // Joining interleaved digits into one atomic group must not change the
  // original same-time row order or phase-based palette assignment.
  return result.sort((a,b)=>a.at-b.at||a.phase-b.phase)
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
  if(profile?.shape==='goldcluster'){
    // Wide carrier crown plus local petals needs a little more projected
    // headroom than a single sphere, but less than the dense supernova.
    const limit=room/(.35*focal*(1+Math.abs(east)/SHOW.range*.42))
    return {east,height,scale:clamp(Math.min(scale*(row.power??1),limit),.20,1.1)}
  }
  // Low effects are anchored to the water. The vertical gesture controls spread.
  const radius=low?Math.min(.98,aspect*Math.min(row.x,1-row.x)*2.8,1.26-row.y):scale
  return {east,height:low?2.6:height,scale:Math.min(radius*(row.power??1),1.18)}
}

const alive=scheduledAlive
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
  let showSeed,visualLap,visuals,origin=0,lastTime=0
  let mode='auto',manual=[],serial=0,aspect=16/9,tempo,surface,liRiver=false
  const held=new Map(),skipped=new Set()
  let program={rows:[],period:SHOW.length},authored=null,limit=MAX_LIVE
  const auto={original:true,phase:0,at:SHOW.lift,kind:defaultKind}
  function reset(){
    origin=0;lastTime=0;manual=[];held.clear();skipped.clear();serial=0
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
      visuals=(authored?.rows??program.rows).map(c=>appearance(c.kind,draw))
    }
    return visuals[authored?Math.round(row.phase/2.39996)-1:row.index]
  }
  function play(next,cues=[]){
    if(!['auto','free','score'].includes(next)||cues.length>MAX_CUES)return false
    if(cues.some(c=>!isSupported(currentKind(c.kind))))return false
    const plan=score(cues)
    if(next==='score'&&!plan.rows.length)return false
    reset()
    mode=next
    authored=next==='score'?plan:null
    program=next==='score'?{...plan,rows:selectScoreRows(plan.rows,limit)}:next==='auto'&&tempo?automatic(tempo):{rows:next==='auto'?[auto]:[],period:SHOW.length}
    return true
  }
  // Keep the show clock and already scheduled sounds running during a handover.
  function transition(next,t){
    const carry=active(t).map(({planned,fade,...shot})=>shot)
    play(next)
    manual=carry
    lastTime=t
    origin=Math.max(t,...carry.map(endOf))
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
        if(row.retireAt!==undefined)shot.retireAt=origin+row.retireAt+lapOffset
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
    lastTime=t
    const rows=between(t-MAX_SLOT,t+.000001)
    return rows.filter(r=>alive(r,t)).map(r=>{
      // Count the launch group before filtering expired petals, so a longer
      // lived bloom never changes size when its neighbours burn out.
      const group=liRiver ? rows.filter(s=>s.at===r.at&&flightTime(s.kind)===flightTime(r.kind)).length : 1
      return {...r,...placement(r,aspect,liRiver,group),look:look(r),age:t-r.at-flightTime(r.kind),
        ...(r.retireAt===undefined?{}:{fade:scheduledFade(r,t)})}
    })
  }
  function add(point,t){
    const kind=currentKind(point.kind??defaultKind)
    if(!isSupported(kind))return 'invalid'
    lastTime=t
    manual=manual.filter(r=>alive(r,t))
    for(const at of skipped)if(at<t-MAX_SLOT)skipped.delete(at)
    const around=between(t-MAX_SLOT,t+lifetime(kind)-1e-6)
    const omit=[]
    for(const time of [t,...around.filter(r=>r.at>t).map(r=>r.at)]){
      const live=around.filter(r=>alive(r,time))
      if(mode==='auto'&&time>t){
        if(time-t<=6||live.length>=limit)omit.push(time)
      }else if(live.length>=limit)return time>t?'reserved':'full'
    }
    omit.forEach(at=>skipped.add(at))
    manual.push({...cue(point.x,point.y,0,kind),...styling(point),at:t,phase:++serial*2.39996,look:appearance(kind,rng)})
    return 'ok'
  }
  function sounds(from,to,accept){
    if(!(to>from))return []
    // Fixed, absolute arrival-time buckets—not launch timestamps. Include
    // the entire buckets at both query boundaries so a stream and one-shot
    // query choose exactly the same representative voices. Legacy sparse
    // scores and the online 18-shell directors retain their full mix.
    const dense=mode==='score'?(authored?.peak??0)>MAX_LIVE:limit>MAX_LIVE
    const width=.25, maxVoices=18
    const lo=dense?Math.floor(from/width)*width:from
    const hi=dense?Math.ceil(to/width)*width:to
    const candidates=between(lo-MAX_SLOT,hi+.46)
    const rows=accept?candidates.filter(accept):candidates
    const events=[]
    for(const row of rows){
      const {east,height}=placement(row,aspect,liRiver)
      const launchEast=liRiver ? east*.22 : east-5
      const pan=clamp(east/SHOW.range,-.85,.85)
      const profile=shellProfiles[row.kind],burst=row.at+flightTime(row.kind)
      function emit(key,when,travel){
        const t=when+travel
        if(t<lo||t>=hi||(row.retireAt!==undefined&&when>=row.retireAt-EPS))return
        // A shoreline effect can burst at the same instant as a shell fired earlier.
        const lift=key==='lift'
        const group=rows.filter(other=>lift
          ?flightTime(other.kind)>0&&Math.abs(other.at-row.at)<.46
          :Math.abs(other.at+flightTime(other.kind)-burst)<.46&&
            (other.retireAt===undefined||other.at+flightTime(other.kind)<other.retireAt-EPS)).length
        events.push({key,t,pan:lift?clamp(launchEast/SHOW.range,-.85,.85):pan,group:dense?Math.min(maxVoices,group):group,kind:row.kind,power:row.power??1,distance:travel*SHOW.soundSpeed,
          seed:Math.round((row.phase+row.at+(key==='rise'?when-burst:0))*10000)})
      }
      if(!profile.low)emit('lift',row.at,delay(0,launchEast,SHOW.range+2))
      emit('bloom',burst,delay(height,east))
      if(profile.shape==='jellyrise')for(const start of riseTimes)if(start>0)emit('rise',burst+start,delay(height,east))
      if(profile.split)emit('split',burst+profile.split,delay(height,east))
    }
    events.sort((a,b)=>a.t-b.t)
    if(!dense)return events
    const eventOrder=(a,b)=>a.t-b.t||a.key.localeCompare(b.key)||a.kind.localeCompare(b.kind)||a.seed-b.seed||a.pan-b.pan
    events.sort(eventOrder)
    const buckets=new Map()
    for(const event of events){
      const key=Math.floor(event.t/width)+'|'+(event.key==='lift'?'lift':'impact')
      if(!buckets.has(key))buckets.set(key,[])
      buckets.get(key).push(event)
    }
    // Preserve spatial/time coverage while bounding expensive impact voices.
    // Adjacent buckets allow a short, natural spread rather than a single pop.
    const bounded=[]
    for(const bucket of buckets.values())
      bounded.push(...sampleIndices(bucket.length,maxVoices).map(i=>bucket[i]))
    return bounded.filter(e=>e.t>=from&&e.t<to).sort(eventOrder)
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
    cues(){return mode==='score'?authored.rows.map(({at,phase,...cue})=>cue):[]},
    get limit(){return limit},
    setLiveLimit(value,t=lastTime){
      const next=liveLimit(value)
      if(next===limit)return
      if(!Number.isFinite(t))t=lastTime
      limit=next
      if(authored){program={...authored,rows:selectScoreRows(authored.rows,limit)};visualLap=undefined}
      // Recheck every future increase in occupancy while existing manual
      // shells are alive. Authored cues are protected; keep all manual
      // shells which still fit, and pre-fade only the genuine surplus.
      const finish=Math.max(t,...manual.map(endOf))
      if(finish>t){
        const planned=between(t-MAX_SLOT,finish).filter(r=>r.planned)
        const checkpoints=[t,...planned.filter(r=>r.at>t).map(r=>r.at),...manual.filter(r=>r.at>t).map(r=>r.at)]
          .sort((a,b)=>a-b)
        for(const at of new Set(checkpoints)){
          const live=manual.filter(r=>alive(r,at))
          const excess=live.length+planned.filter(r=>alive(r,at)).length-limit
          if(excess>0)for(const r of live.sort((a,b)=>retirementOrder(a,b,at)).slice(0,excess))
            r.retireAt=Math.min(endOf(r),at)
        }
      }
    },
    clearInserts(){manual=[]},
    transition,surface:switchSurface,tempo(value){tempo=value;if(mode==='auto')play('auto')},play,reset,add,active,sounds,get mode(){return mode},
    resize(w,h){aspect=w/h}}
}
