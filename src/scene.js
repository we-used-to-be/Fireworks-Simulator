import * as T from 'three'
import {bank,noiseMap} from './bank.js'
import {fireworks} from './fire.js'
import {shellCache} from './shellCache.js'
import {SHOW,breeze,windTravel,meanWind,shoreWind} from './show.js'
import {renderSize} from './adaptive.js'
import {MAX_LIVE, SLOT, ASCENT, burnAge} from './director.js'
import {sampleIndices,densityWeight,particleRatio,lodExposureGain,progressiveParticleOrder} from './density.js'
import fragmentShader from './lake.glsl'
import atmosphere from './air.glsl'
import {shoreline,surfaces} from './content.js'
import {flightTime,defaultKind,shellProfiles,styleIds} from './profiles.js'

const quadVertex=`varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
function plateSettings(place){
  const liRiver=false
  return {
    surface:surfaces.indexOf(place.surface),waveScale:place.wave,liRiver,liColor:place.id==='lijiang',
    horizonUV:place.horizonUV,moonU:place.moonU,plateFocus:place.focusU??.5,
    waterLine:liRiver ? place.horizonUV : SHOW.horizon,
    mirrorScale:liRiver ? .225 : SHOW.mirrorScale
  }
}
const blur=`varying vec2 uv0; uniform sampler2D src;uniform vec2 offset;
void main(){
  vec3 sum=texture2D(src,uv0).rgb*.2;
  for(int i=1;i<=5;i++){
    vec2 d=float(i)*offset;
    sum+=(texture2D(src,uv0+d).rgb+texture2D(src,uv0-d).rgb)*(.199*exp(-.125*float(i*i)));
  }
  gl_FragColor=vec4(sum,1.);
}`

export async function createScene(canvas,setting=shoreline){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false})
  const gl=renderer.getContext()
  const limit=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    ...gl.getParameter(gl.MAX_VIEWPORT_DIMS))
  if(!gl.getExtension('EXT_color_buffer_float'))throw Error('需要支持浮点颜色缓冲的 WebGL 2 设备')
  renderer.info.autoReset=false
  let ridge=await new T.TextureLoader().loadAsync(setting.plate)
  const plants=bank(),noiseTex=noiseMap()
  const camera=new T.Camera(), plane=new T.PlaneGeometry(2,2)
  const target=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const [stars,h,v,wide,soft]=Array.from({length:5},target)
  const uniforms=obj=>Object.fromEntries(Object.entries(obj).map(([k,value])=>[k,{value}]))
  const u=uniforms({
    ridge,noiseTex,plants,fire:stars.texture,nearHalo:v.texture,farHalo:soft.texture,air:h.texture,
    travel:0,variation:0,drift:1,lamp:new T.Vector3(),
    weather:Array.from({length:MAX_LIVE},()=>new T.Vector4()),
    ...plateSettings(setting),size:new T.Vector2(),focus:1,eye:SHOW.eye,
    windLevel:1,wind:1,living:true,sec:0,clockTime:0,waves:1,activeFire:false,spread:1,phase:0,exposure:1,
    detail:false,customTint:false,tailLength:1,style:0,softLight:0,pigment:new T.Vector3(),accent:new T.Vector3(),
    smoke:Array.from({length:MAX_LIVE},()=>new T.Vector4()), emitterFade:new Float32Array(MAX_LIVE),
    colors:Array.from({length:MAX_LIVE},()=>new T.Vector3()),
    emitters:Array.from({length:MAX_LIVE},()=>new T.Vector4()),
    sizes:new Float32Array(MAX_LIVE), count:0,
    particleCutoff:0,particleFeather:0,centre:new T.Vector3(SHOW.east,SHOW.height,SHOW.range)
  })
  const shells=shellCache(profile=>fireworks(u,profile))
  const resolveShell=(kind=defaultKind)=>shells.resolve(shellProfiles[kind])
  const {flower}=resolveShell()
  function quad(fragmentShader,uniforms){
    const mat=new T.ShaderMaterial({fragmentShader,vertexShader:quadVertex,uniforms,depthTest:false,depthWrite:false})
    const mesh=new T.Mesh(plane,mat)
    mesh.frustumCulled=false
    return mesh
  }
  const view=quad(fragmentShader,u)
  const mist=quad('#define MAX_LIVE '+MAX_LIVE+'\n'+atmosphere,u)
  const passes=[[stars,h,1,0],[h,v,0,1],[v,wide,1,0],[wide,soft,0,1]].map(([from,to,x,y])=>{
    const offset=new T.Vector2()
    return {to,x,y,offset,mesh:quad(blur,uniforms({src:from.texture,offset}))}
  })
  function resize(width,height,quality=0){
    const {w,h:hgt,detail}=renderSize(width,height,quality,limit)
    u.detail.value=detail
    renderer.setSize(w,hgt,false)
    stars.setSize(w,hgt)
    u.size.value.set(w,hgt)
    u.focus.value=SHOW.focal*Math.min(hgt,w/1.03)
    for(const p of passes){
      const n=p.to===h||p.to===v?2:8
      p.to.setSize(Math.ceil(w/n),Math.ceil(hgt/n))
      p.offset.set(p.x/p.to.width,p.y/p.to.height)
    }
  }
  // The atmosphere shader has a fixed uniform budget. A dense show still
  // draws every admitted shell; only the expensive smoke field is sampled.
  const lodCache=new Map(),lampColor=new T.Vector3()
  function renderParticles(mesh,ratio,shape,part,exposure){
    const original=mesh.geometry
    u.exposure.value=exposure*lodExposureGain(ratio)
    if(ratio>=1){
      u.particleFeather.value=0
      renderer.render(mesh,camera);return
    }
    // Exactly one cached progressive geometry per original, with a variable
    // instance count and soft edge. The original is still used at <=18.
    let geometry=lodCache.get(original)
    if(!geometry){
      geometry=new T.InstancedBufferGeometry()
      geometry.setIndex(original.index)
      const ids=progressiveParticleOrder(original.instanceCount,shape,part)
      for(const [key,attr] of Object.entries(original.attributes)){
        if(!attr.isInstancedBufferAttribute){geometry.setAttribute(key,attr);continue}
        if(key==='particleRank')continue
        const array=new Float32Array(ids.length*attr.itemSize)
        for(const [i,id] of ids.entries())array.set(attr.array.subarray(id*attr.itemSize,(id+1)*attr.itemSize),i*attr.itemSize)
        geometry.setAttribute(key,new T.InstancedBufferAttribute(array,attr.itemSize))
      }
      geometry.setAttribute('particleRank',new T.InstancedBufferAttribute(Float32Array.from(ids,(_,i)=>i),1))
      lodCache.set(original,geometry)
    }
    const cutoff=original.instanceCount*ratio,feather=4
    geometry.instanceCount=Math.min(original.instanceCount,Math.ceil(cutoff+feather))
    u.particleCutoff.value=cutoff
    u.particleFeather.value=feather
    mesh.geometry=geometry
    try{renderer.render(mesh,camera)}finally{mesh.geometry=original}
  }
  function draw(t,weatherTime=t,waves=1,shots){
    renderer.info.reset()
    // The single-shot path also supports deterministic reference renders.
    const age=t%SHOW.length-SHOW.burst
    const list=shots??(age>=-ASCENT&&age<SLOT-ASCENT?
      [{east:u.centre.value.x,height:u.centre.value.y,age,phase:0,scale:1}]:[])
    const windScale=u.windLevel.value*shoreWind(setting)
    u.wind.value=breeze(weatherTime)*windScale
    u.travel.value=windTravel(weatherTime)*windScale
    u.lamp.value.setScalar(0)
    u.clockTime.value=weatherTime;u.waves.value=waves
    const mistSlots=new Map(sampleIndices(list.length,MAX_LIVE).map((index,slot)=>[index,slot]))
    // Smooth launch/expiry weights are deterministic in show time.
    const pressure=list.length<=18?list.length:list.reduce((sum,shot)=>{
      const since=shot.age+flightTime(shot.kind),slot=shellProfiles[shot.kind??defaultKind].slot
      return sum+densityWeight(since,slot-since,shot.fade??1)
    },0)
    u.count.value=mistSlots.size
    u.activeFire.value=list.length>0
    if(u.activeFire.value){
      renderer.setRenderTarget(stars)
      renderer.autoClear=false
      renderer.clear()
      // Ignore ascending and spent shells when metering local exposure.
      // Smooth weights prevent a flash when a neighbour leaves its slot.
      let lights=0
      for(const {age,fade=1} of list)lights+=fade*T.MathUtils.smoothstep(age,0,.1)*(1-T.MathUtils.smoothstep(age,1.7,3.1))
      const adaptation=1/Math.sqrt(Math.max(1,lights))
      for(const [i,shot] of list.entries()){
        const {flower,comet,secondary}=resolveShell(shot.kind)
        const {age,phase,scale,east,height}=shot,fade=T.MathUtils.clamp(shot.fade??1,0,1)
        u.centre.value.set(east,height,shots?SHOW.range:u.centre.value.z)
        const slot=mistSlots.get(i)
        if(slot!==undefined){u.emitters.value[slot].set(east,height,u.centre.value.z,age);u.sizes.value[slot]=scale;u.emitterFade.value[slot]=fade}
        const profile=shellProfiles[shot.kind??defaultKind]
        u.style.value=styleIds[profile.shape]
        const dye=shot.color?.slice(1).match(/../g).map(hex=>parseInt(hex,16)/255)
        const palette=dye?[dye,dye]:shot.look?.palette
        u.customTint.value=!!palette||profile.id!==defaultKind
        u.tailLength.value=Math.min(1.8,profile.tail*(shot.trail??1))
        u.pigment.value.fromArray(palette?.[0]??profile.tint)
        u.accent.value.fromArray(palette?.[1]??(profile.id==='shifting'?[.2,.7,1]:profile.tint))
        if(!palette&&profile.id==='jellyrise')u.accent.value.set(1,.15,.42)
        if(!palette&&profile.id==='supernova')u.accent.value.set(.76,.90,1.)
        if((dye||!palette&&profile.id!=='shifting')&&profile.shape==='shifting')u.accent.value.set(1,1,1)
        lampColor.copy(u.pigment.value).lerp(u.accent.value,.28)
        if(slot!==undefined)u.colors.value[slot].copy(lampColor)
        u.variation.value=shot.look?.variation??0
        u.drift.value=meanWind(weatherTime,age)*windScale
        const rising=profile.shape==='jellyrise'
        const flash=rising?0:T.MathUtils.smoothstep(age,0,.038)*Math.exp(-Math.max(0,age)*5.4)*(1-u.softLight.value)
        const second=secondary&&profile.split?T.MathUtils.smoothstep(age,profile.split,profile.split+.14)*
          (1-T.MathUtils.smoothstep(age,profile.split+.14,profile.split+1.8)):0
        const glow=(rising?.34*T.MathUtils.smoothstep(age,0,.72)*(1-T.MathUtils.smoothstep(age,3.2,5.4)):
          T.MathUtils.smoothstep(age,0,.16)*(1-T.MathUtils.smoothstep(age,.48,2.8))+second*.92)*(1-u.softLight.value*.65)
        const strength=fade*(flash*.85+glow*.39)*scale*adaptation*(u.liRiver.value?.46:1)
        if(slot!==undefined)u.weather.value[slot].set(u.drift.value,u.variation.value,strength,fade*flash*2.45*scale)
        u.lamp.value.addScaledVector(lampColor,strength)
        if(profile.shape==='saturn'&&(dye||!palette))u.accent.value.set(1,.65,.2)
        if(slot!==undefined){
          if(shot.look)u.smoke.value[slot].fromArray(shot.look.smoke)
          else u.smoke.value[slot].set(0,1,0,profile.slot-flightTime(shot.kind))
        }
        u.phase.value=profile.shape==='ring'?
          (shot.planned&&shot.color?-.42*Math.sign(east):.18+.48*Math.sin(phase)):phase
        u.spread.value=scale
        let overlap=1
        for(const s of list)if(s!==shot&&Math.abs(s.east-east)<45&&Math.abs(s.height-height)<40)
          overlap+=(s.fade??1)*(1-T.MathUtils.smoothstep(Math.abs(s.age-age),1,1.6))*
            T.MathUtils.smoothstep(s.age,-.15,.1)*(1-T.MathUtils.smoothstep(s.age,2.25,4.2))
        const exposure=fade*(u.softLight.value?.48:1)/Math.sqrt(overlap)*(u.liRiver.value?(profile.low?.54:.75):1)
        const ratio=part=>particleRatio(pressure,profile.shape,part,list.length,age+flightTime(shot.kind))
        if(fade>0){
          u.sec.value=age
          if(comet&&age<1.1)renderParticles(comet,ratio('comet'),profile.shape,'comet',exposure)
          u.sec.value=burnAge(age)
          if(age>=0.)renderParticles(flower,ratio('flower'),profile.shape,'flower',exposure)
          if(secondary&&age>=(profile.split??0))renderParticles(secondary,ratio('secondary'),profile.shape,'secondary',exposure)
        }
      }
      renderer.autoClear=true
      for(const p of passes){
        renderer.setRenderTarget(p.to)
        renderer.render(p.mesh,camera)
      }
      renderer.setRenderTarget(h)
      renderer.render(mist,camera)
    }
    renderer.setRenderTarget(null)
    renderer.render(view,camera)
  }
  let ticket=0
  async function change(next){
    const request=++ticket
    if(next===setting)return true
    const texture=await new T.TextureLoader().loadAsync(next.plate)
    if(request!==ticket){texture.dispose();return false}
    const old=ridge
    u.ridge.value=ridge=texture
    for(const [key,value] of Object.entries(plateSettings(next)))u[key].value=value
    setting=next
    old.dispose()
    return true
  }
  function dispose(){
    ticket++
    for(const geometry of lodCache.values())geometry.dispose()
    lodCache.clear()
    shells.dispose()
    for(const o of [view,mist,...passes.map(p=>p.mesh)])o.material.dispose()
    for(const o of [plane,ridge,plants,noiseTex,stars,h,v,wide,soft])o.dispose()
    renderer.dispose()
  }
  return {renderer,gl,resize,draw,change,get place(){return setting},dispose,stars,flower,u}
}

