import {readScore} from './scoreJson.js'
import {portable} from './studioStore.js'

const text=(v,max)=>typeof v==='string'?v.replace(/[\x00-\x1f]/g,' ').trim().slice(0,max):''
export function lettering({title,date,credit}){
  return {title:text(title,32),date:text(date,20),credit:text(credit,32)}
}

// Construct a fresh allowlisted payload in both directions. Only data
// supported by the standard player can travel with a standalone page.
export function presentation(input,places){
  const {mode,scene,tempo}=input
  if(input.version!==1||!['score','auto'].includes(mode)||!places.has(scene)||!portable([],scene))
    throw Error('请使用内置场景和自动观赏或已应用的烟花秀')
  const data={version:1,mode,scene,...lettering(input)}
  if(mode==='auto'){
    if(!['calm','quiet','classic'].includes(tempo))throw Error('无法识别自动节奏')
    return {...data,tempo}
  }
  const name=text(input.name,20)||'烟花模拟器'
  const {cues}=readScore(JSON.stringify({version:1,name,scene,cues:input.cues}),places)
  if(!portable(cues,scene))throw Error('这场烟花秀使用了本地花型，请保存为视频')
  return {...data,name,cues}
}

export function withPresentation(template,show){
  const json=JSON.stringify(show).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
  const marker='id="presentation" type="application/json">null'
  if(!template.includes(marker))throw Error('未找到离线模板')
  return template.replace(marker,()=>marker.slice(0,-4)+json)
}

export function standalone(template,script,show){
  const [before,after]=template.split('/* BUNDLE */')
  if(!after||!script)throw Error('未找到离线模板')
  return new Blob([withPresentation(before,show),script,after],{type:'text/html;charset=utf-8'})
}

export function dimensions(format,size){
  const short=size==='2160'?2160:1080,long=short/9*16
  if(format==='portrait')return {width:short,height:long}
  if(format==='square')return {width:short,height:short}
  return {width:long,height:short}
}

export function captionAlpha(t,length){
  const edge=Math.min(4,length/2)
  const fade=v=>Math.max(0,Math.min(1,(edge-v)/.6))
  return [fade(t),fade(length-t)]
}

// Output in the target's pixel coordinates. Keep the central sky clear.
export function inscribe(ctx,{title,date,credit},t,length){
  if(!title&&!date&&!credit)return
  const {width:w,height:h}=ctx.canvas
  const u=Math.min(w,h)/1080
  const [intro,outro]=length?captionAlpha(t,length):[1,1]
  if(!intro&&!outro)return
  ctx.save()
  ctx.textAlign='center';ctx.textBaseline='middle'
  function shade(y,extent,opacity){
    const gradient=ctx.createLinearGradient(0,y,0,y+extent)
    gradient.addColorStop(0,'rgba(1,7,18,.68)');gradient.addColorStop(1,'rgba(1,7,18,0)')
    ctx.globalAlpha=opacity
    ctx.fillStyle=gradient
    ctx.fillRect(0,y,w,extent)
  }
  if(intro&&(title||date))shade(0,h*.21,intro)
  if(outro&&credit)shade(h,-h*.19,outro)
  ctx.shadowColor='#030917';ctx.shadowBlur=9*u
  function line(value,y,size,opacity,serif){
    if(!value||!opacity)return
    ctx.globalAlpha=opacity
    const font=serif?'Georgia, "Songti SC", SimSun, serif':'system-ui, "Microsoft YaHei", sans-serif'
    ctx.font=size*u+'px '+font
    const fit=Math.min(1,w*.86/Math.max(1,ctx.measureText(value).width))
    if(fit<1)ctx.font=size*u*fit+'px '+font
    ctx.fillStyle=serif?'#ffe8c3':'#d4e1f5'
    ctx.fillText(value,w*.5,y,w*.88)
  }
  line(title,h*.076,54,intro,true)
  line(date,h*.076+(title?51*u:0),24,intro,false)
  line(credit,h*.913,33,outro,true)
  ctx.restore()
}
