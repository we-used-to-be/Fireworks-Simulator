import {timbre,roomResponse,burstBank,launchSample,ornamentSparkSample} from './acoustics.js'
import {shellProfiles,defaultKind} from './profiles.js'
import {shoreline,goldenShell} from './content.js'
import {eventsBetween,random,breeze,shoreWind} from './show.js'

function source(ctx,buffer,output,at,volume,rate=1,pan=0,loop=false){
  const s=ctx.createBufferSource()
  s.buffer=buffer;s.loop=loop;s.playbackRate.value=rate
  const g=ctx.createGain();g.gain.value=volume
  const stereo=ctx.createStereoPanner();stereo.pan.value=pan
  s.connect(stereo).connect(g).connect(output)
  s.start(at)
  return s
}

// Equal-power overlap between the end of the bed and its first 1.8 seconds.
function seam(ctx,buffer){
  const n=Math.floor(1.8*ctx.sampleRate)
  const out=ctx.createBuffer(buffer.numberOfChannels,buffer.length-n,ctx.sampleRate)
  for(let k=0;k<buffer.numberOfChannels;k++){
    const a=buffer.getChannelData(k),b=out.getChannelData(k)
    b.set(a.subarray(n))
    for(let i=0;i<n;i++){
      const f=i/n*Math.PI/2,j=b.length-n+i
      b[j]=Math.cos(f)*b[j]+Math.sin(f)*a[i]
    }
  }
  return out
}

export async function samples(ctx){
  const entries=await Promise.all(Object.entries({...shoreline.ambience,...goldenShell.samples}).map(async([key,url])=>{
    const b=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
    // Tame isolated close splashes while preserving the quieter continuous wash.
    if(key==='water')for(let c=0;c<b.numberOfChannels;c++){
      const ch=b.getChannelData(c)
      for(let j=0;j<ch.length;j++)ch[j]=.048*Math.tanh(ch[j]/.048)
    }
    return [key,key==='night'||key==='water'?seam(ctx,b):b]
  }))
  return Object.fromEntries(entries)
}

export function room(ctx,buffers,volume,includeBeds=true,initialScene=shoreline){
  const master=ctx.createGain()
  master.gain.value=0
  master.gain.linearRampToValueAtTime(volume,ctx.currentTime+.7)
  const effects=ctx.createGain(),ambient=ctx.createGain(),duck=ctx.createGain()
  effects.connect(master);ambient.connect(duck).connect(master)
  const trim=ctx.createGain()
  trim.gain.value=1.58
  const limiter=ctx.createWaveShaper()
  limiter.curve=Float32Array.from({length:4097},(_,i)=>{
    const x=i/2048-1,a=Math.abs(x)
    return Math.sign(x)*(a<.58?a:.58+.29*Math.tanh((a-.58)/.29))
  })
  master.connect(trim).connect(limiter).connect(ctx.destination)
  const rand=random(9362)
  const tail=ctx.createBuffer(2,Math.floor(ctx.sampleRate*2.8),ctx.sampleRate)
  for(let k=0;k<2;k++){
    const arr=tail.getChannelData(k)
    let low=0
    for(let j=Math.floor(.165*ctx.sampleRate);j<arr.length;j++){
      const t=j/ctx.sampleRate-.165
      low+=.089*(rand()-.5-low)
      arr[j]=low*Math.exp(-1.86*t)*(1-Math.exp(-43*t))
    }
  }
  function returns(){
    const send=ctx.createConvolver()
    send.buffer=tail
    const level=ctx.createGain();level.gain.value=.54
    send.connect(level).connect(effects)
    return [send,level]
  }
  let [echo,wet]=returns()
  const voices=new Set()
  const burst=burstBank(ctx,buffers.bloom)
  const lifts=Array.from({length:3},(_,variant)=>{
    const wave=launchSample(ctx.sampleRate,variant)
    const buffer=ctx.createBuffer(1,wave.length,ctx.sampleRate)
    buffer.getChannelData(0).set(wave)
    return buffer
  })
  const ornaments=new Map()
  function ornamentTexture(shape){
    if(!ornaments.has(shape)){
      const wave=ornamentSparkSample(ctx.sampleRate,shape)
      if(!wave)return null
      const buffer=ctx.createBuffer(1,wave.length,ctx.sampleRate)
      buffer.getChannelData(0).set(wave)
      ornaments.set(shape,buffer)
    }
    return ornaments.get(shape)
  }
  const music=ctx.createGain()
  music.gain.value=.25
  music.connect(master)
  let lastWind=-1,firstReport=true
  let response=roomResponse(shoreline)
  let bedGroup
  function changeBed(scene){
    lastWind=-1
    response=roomResponse(scene)
    if(!includeBeds||bedGroup?.scene===scene)return
    const at=ctx.currentTime
    const group=ctx.createGain()
    const beds=[]
    group.connect(ambient)
    group.gain.value=bedGroup?0:1
    group.gain.linearRampToValueAtTime(1,at+.8)
    if(bedGroup){
      const old=bedGroup
      old.group.gain.cancelAndHoldAtTime(at)
      old.group.gain.linearRampToValueAtTime(0,at+.75)
      for(const s of old.beds)s.stop(at+.76)
      // A suspended audio context will not run scheduled stops until it resumes.
      if(ctx.state!=='running')old.group.disconnect()
    }
    bedGroup={scene,group,beds}
    const [water,rate,night,wind,frequency]=scene.bed
    function loop(buffer,out,level,speed,pan){
      if(!level)return
      const s=source(ctx,buffer,out,at,level,speed,pan,true)
      beds.push(s)
      s.onended=()=>{s.disconnect();group.disconnect()}
    }
    if(scene.buffer){
      loop(scene.buffer,group,1,1,0)
      return
    }
    loop(buffers.water,group,water,rate,.24)
    loop(buffers.night,group,night,.78,-.18)
    const wash=ctx.createBiquadFilter()
    const air=ctx.createGain()
    air.connect(group)
    bedGroup.air=air
    wash.type='lowpass';wash.frequency.value=frequency;wash.connect(air)
    loop(buffers.night,wash,wind,.65,-.4)
    if(scene.id!=='reed-bank'){
      // Slowly moving wind with independent stereo eddies, unique to each shore.
      const windNoise=ctx.createBuffer(2,ctx.sampleRate*9,ctx.sampleRate)
      const rng=random(frequency*37)
      for(let c=0;c<2;c++){
        const ch=windNoise.getChannelData(c)
        let smooth=0
        for(let i=0;i<ch.length;i++){
          smooth+=.035*(rng()-.5-smooth)
          ch[i]=smooth*(.67+.23*Math.sin(2*Math.PI*i/ch.length+c))
        }
      }
      loop(windNoise,wash,.13*wind,.72+rate*.14,0)
    }
  }
  changeBed(initialScene)
  function play(key,at,{pan=0,group=1,kind=defaultKind,distance=218,seed=24876,power=1}={}){
    if(!['lift','bloom','split','rise'].includes(key))return
    const profile=shellProfiles[kind],shape=profile.shape
    const [,attack,,scatter,span]=timbre[shape]
    const rng=random(seed)
    const far=Math.max(0,Math.min(1,(distance-218)/66))
    const scale=(1-.27*far)*Math.sqrt(power)/group**.75
    const [wetLevel,...bounces]=response
    const pitch=(.96+.08*rng())*(1-.07*far)*power**(-.27)
    function add(buffer,time,vol,rate,pan,send=false){
      const node=source(ctx,buffer,effects,time,vol*scale,rate*pitch*profile.rate,Math.max(-1,Math.min(1,pan)))
      if(send){
        const gain=ctx.createGain()
        gain.gain.value=scale*wetLevel*(1+.42*far)
        node.connect(gain).connect(echo)
      }
      voices.add(node)
      node.onended=()=>{voices.delete(node);node.disconnect()}
    }
    if(key==='lift'){
      // A distant mortar puff, much quieter than the main report. It follows
      // the same attenuation, pan, FX volume, mute, seek and voice cleanup.
      add(lifts[Math.floor(rng()*3)],at,.22*(1-.28*far),.92+.11*rng(),pan)
      return
    }
    if(shape==='jellyrise'){
      // A quiet puff for each launch, with a short, airy sizzle.
      const side=pan+(rng()-.5)*.21
      add(lifts[Math.floor(rng()*3)],at,.16,.91+rng()*.22,side)
      add(ornamentTexture(shape),at+.038,.23,.77+rng()*.18,side)
      add(buffers.crack,at+.10,.045,1.1+rng()*.17,side)
      return
    }
    const body=burst(shape,Math.floor(rng()*3))
    if(key==='split'){
      if(shape==='supernova'){
        add(body,at,.91,.78,pan,true)
        add(ornamentTexture(shape),at+.035,.34,1,pan)
        for(let i=0;i<16;i++)
          add(buffers.crack,at+.016+i*.026,.087*(1-i/25),.86+rng()*.71,pan+(rng()-.5)*.98)
        return
      }
      if(shape==='goldcluster'){
        // Quiet, scattered digital crackles rather than a second large report.
        add(ornamentTexture(shape),at,.25,1,pan)
        for(let i=0;i<5;i++)add(buffers.crack,at+i*.08+rng()*.035,.068-i*.006,
          1.1+rng()*.29,pan+(rng()-.5)*.42)
        return
      }
      // A cluster of small reports for mille, a tight double snap for cross.
      const clusters=shape==='mille'?6:2
      for(let i=0;i<clusters;i++){
        const t=at+i*(clusters===2?.093:.105)
        const side=pan+(rng()-.5)*.38
        add(body,t,clusters===2?.39:.26,1.4+.28*rng(),side)
        add(buffers.crack,t+.006,.18,1.14+.28*rng(),side)
      }
    }else{
      const fan=shape==='fan'
      if(includeBeds){
        // A short dip in the ambient bed makes room for the report. Release
        // gradually after the last burst, without raising either bus gain.
        const t=Math.max(ctx.currentTime,at)
        duck.gain.cancelAndHoldAtTime(t)
        // With no prior event a ramp starts at scheduling time. Pin its
        // start to the first report, even after a long quiet introduction.
        if(firstReport){duck.gain.setValueAtTime(1,t);firstReport=false}
        duck.gain.linearRampToValueAtTime(1-Math.min(.39,.10*power+.032*group),t+.06)
        duck.gain.setTargetAtTime(1,t+.22,.48)
      }
      const level=fan?.29:profile.split?.78:1.05
      add(body,at,level,.81,pan, !fan)
      add(buffers.crack,at+.012,attack*(1-.51*far),.72,pan)
      for(const [dt,volume,side] of bounces)
        add(body,at+dt*(1-.16*pan*side),volume*level,.61+.07*rng(),side)
      if(fan){
        for(let i=0;i<9;i++)add(buffers.crack,at+i*.056,.106,.9+.24*rng(),pan+(i-4)*.052)
      }
      if(shape==='waterburst')add(buffers.crack,at+.082,.22,.46,-pan*.84)
      const texture=ornamentTexture(shape)
      if(texture&&shape!=='supernova'&&shape!=='goldcluster')add(texture,at+.18,.28,.99,pan)
      for(let i=0;i<profile.grain;i++){
        const t=rng()**1.5
        add(buffers.crack,at+scatter+span*t,.005+.029*(1-t)*rng(),1.23+rng()*.8,pan+(rng()-.5)*.58)
      }
    }
  }
  function clear(){
    for(const s of voices){s.stop();s.disconnect()}
    voices.clear()
    duck.gain.cancelScheduledValues(ctx.currentTime)
    duck.gain.setTargetAtTime(1,ctx.currentTime,.05)
    firstReport=true
    echo.disconnect();wet.disconnect()
  }
  return {
    play,changeBed,music,
    wind(value,at=ctx.currentTime){
      if(Math.abs(value-lastWind)<.012)return
      lastWind=value
      bedGroup?.air?.gain.setTargetAtTime(value,at,.16)
    },
    tracks({fx,bed,soft,musicLevel=.25}){
      music.gain.setTargetAtTime(musicLevel,ctx.currentTime,.04)
      effects.gain.setTargetAtTime(fx*(soft?.52:1),ctx.currentTime,.04)
      ambient.gain.setTargetAtTime(bed,ctx.currentTime,.04)
    },
    clear(){clear();[echo,wet]=returns()},
    level(v){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(v,ctx.currentTime,.042)},
    close(){clear();bedGroup?.beds.forEach(s=>s.stop());bedGroup?.group.disconnect();master.disconnect()},
    count:()=>voices.size
  }
}

// The offline mix follows the same event clock and room as playback. Pre-roll
// includes recent bursts and their reflections when a clip starts mid-show.
async function offlineMix({start,seconds,eventsFor,place,volume,tracks,windLevel,reduced,file,signal,progress}){
  const rate=48000,offset=Math.min(Math.round(start*rate),rate*4)
  const origin=Math.max(0,start-offset/rate)
  const ctx=new OfflineAudioContext(2,Math.round(seconds*rate)+offset,rate)
  const clips=await samples(ctx)
  signal.throwIfAborted()
  const mix=room(ctx,clips,volume,true,place)
  mix.tracks(tracks)
  for(let i=0;i<ctx.length/rate;i+=.2)
    mix.wind(windLevel*shoreWind(place)*breeze(reduced?0:origin+i),i)
  if(file){
    const src=ctx.createBufferSource()
    src.buffer=await ctx.decodeAudioData(await file.arrayBuffer())
    signal.throwIfAborted()
    src.loop=true;src.connect(mix.music);src.start(0,origin%src.buffer.duration)
  }
  // Scheduling the whole performance at once makes the browser traverse
  // thousands of silent, future voices in every audio block. Feed one
  // continuous context in 2 s windows (750 render quanta at 48 kHz) so
  // reverb, loops and voice envelopes cross the boundaries unchanged.
  const events=eventsFor(origin,start+seconds)
  const step=typeof ctx.suspend==='function'?2*rate:ctx.length
  let cursor=0,finished
  try{
    for(let from=0;from<ctx.length;from+=step){
      signal.throwIfAborted()
      const end=Math.min(ctx.length,from+step)
      while(cursor<events.length&&events[cursor].t-origin<end/rate){
        const e=events[cursor++]
        mix.play(e.key,e.t-origin,e)
      }
      const pause=end<ctx.length?ctx.suspend(end/rate):null
      if(!finished)finished=ctx.startRendering()
      else await ctx.resume()
      if(!pause)break
      await Promise.race([pause,finished])
      progress?.(end/ctx.length)
    }
  }catch(error){
    if(finished&&ctx.state==='suspended'){
      // OfflineAudioContext has no close(). Let the disconnected bus drain
      // instead of retaining a suspended render after cancellation.
      mix.close()
      ctx.resume().catch(()=>{})
      finished.catch(()=>{})
    }
    throw error
  }
  const pcm=await finished
  signal.throwIfAborted()
  return {pcm,offset}
}

export function createAudio(timeline,diagnostic,eventsFor=eventsBetween){
  let windLevel=1,reduced=false
  let place=shoreline
  let tracks={fx:1,bed:1,soft:false}
  let ctx,mix,decoding,timer,next=0,offset=0,muted=true,volume=.72
  // Relate the monotonic animation clock to the presentation time of audio.
  function calibrate(){
    const now=performance.now()*.001
    const stamp=ctx.getOutputTimestamp?.()
    const heard=stamp?.performanceTime>0
      ? stamp.contextTime+Math.max(0,now-stamp.performanceTime*.001)
      : ctx.currentTime-(ctx.outputLatency||0)-(ctx.baseLatency||0)
    offset=timeline.read(now)-heard
  }
  function pump(){
    if(!mix||!timeline.running||ctx.state!=='running')return
    calibrate()
    mix.wind(windLevel*shoreWind(place)*breeze(reduced?0:timeline.read(performance.now()*.001)))
    const start=Math.max(next,ctx.currentTime+offset)
    const end=ctx.currentTime+offset+.22
    for(const e of eventsFor(start,end)){
      const at=e.t-offset
      mix.play(e.key,at,e)
      diagnostic?.({key:e.key,at:e.t,pan:e.pan,group:e.group,lead:at-ctx.currentTime,offset,serial:timeline.serial})
    }
    next=Math.max(next,end)
  }
  let track
  function removeTrack(){
    if(!track)return
    track.player.pause()
    track.node.disconnect()
    URL.revokeObjectURL(track.player.src)
    track=null
  }
  async function soundtrack(file){
    if(!file){removeTrack();return}
    if(!mix)await enable()
    const player=new Audio(URL.createObjectURL(file))
    player.loop=true
    const node=ctx.createMediaElementSource(player)
    try{
      await player.play()
      removeTrack()
      track={player,node,file}
      if(Number.isFinite(player.duration)&&player.duration>0)
        player.currentTime=timeline.read(performance.now()*.001)%player.duration
      node.connect(mix.music)
      if(!timeline.running)player.pause()
    }catch(e){
      node.disconnect()
      URL.revokeObjectURL(player.src)
      throw e
    }
  }
  async function enable(){
    ctx??=new AudioContext({latencyHint:'interactive'})
    await ctx.resume()
    decoding??=samples(ctx).catch(e=>{decoding=null;throw e})
    const clips=await decoding
    if(!mix){
      mix=room(ctx,clips,volume)
      mix.tracks(tracks)
      mix.changeBed(place)
      timer=setInterval(pump,32)
    }else mix.level(volume)
    muted=false
    if(!timeline.running)await ctx.suspend()
    pump()
  }
  return {
    enable,soundtrack,
    get trackDuration(){return track?.player.duration??0},
    get canIncludeTrack(){return !!track&&track.file.size<=128*1024*1024&&track.player.duration<=1200},
    offline(start,seconds,includeMusic,signal,progress){
      if(includeMusic&&!this.canIncludeTrack)throw Error('请先选择 20 分钟、128 MiB 以内的配乐')
      return offlineMix({start,seconds,eventsFor,place,volume,tracks,windLevel,reduced,
        file:includeMusic?track.file:null,signal,progress})
    },
    wind(value,still){windLevel=value;reduced=still},
    scene(value){place=value;if(timeline.running)mix?.changeBed(value)},
    tracks(settings){tracks=settings;mix?.tracks(tracks)},
    reconnect(){if(ctx&&timeline.running&&!muted)ctx.resume().then(pump)},
    get muted(){return muted},
    mute(){muted=true;mix?.level(0)},
    level(v){volume=v;if(!muted)mix?.level(v)},
    pause(){track?.player.pause();if(ctx)ctx.suspend()},
    resume(){track?.player.play().catch(()=>{});mix?.changeBed(place);if(ctx)ctx.resume().then(pump)},
    seek(position){
      next=position
      mix?.clear()
      if(track&&Number.isFinite(track.player.duration))track.player.currentTime=position%track.player.duration
      pump()
    },
    replay(){
      if(track){track.player.currentTime=0;track.player.play().catch(()=>{})}
      next=0;mix?.changeBed(place);mix?.clear();if(ctx)ctx.resume().then(pump)},
    status(){return {muted,state:ctx?.state,voices:mix?.count(),next}},
    close(){removeTrack();clearInterval(timer);mix?.close();ctx?.close()}
  }
}

