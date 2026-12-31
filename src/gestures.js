import {aim,MAX_CUES} from './director.js'
import {styling} from './format.js'

export function pattern(name,p){
  if(name==='single')return [p]
  const xs=name==='pair'?[-1,1]:[-2,-1,0,1,2]
  const x=Math.min(.91-.13*xs.at(-1),Math.max(.09+.13*xs.at(-1),p.x))
  return xs.map(i=>{
    const dy=name==='fan'?Math.abs(i)*.067:name==='wave'?Math.cos(i*2)*.075:name==='stairs'?-i*.055:0
    const y=Math.max(name==='fan'?.16:.27,Math.min(name==='fan'?.346:.37,p.y))
    return {...p,...aim(x+i*.13,name==='pair'?p.y:y+dy)}
  })
}

export function makeTake(){
  const cues=[]
  let first,previous=0,trimmed=false
  return {
    cues,get trimmed(){return trimmed},
    add(p,time){
      if(cues.length>=MAX_CUES)return
      first??=time
      const at=Math.round((time-first)*100)
      if(at-previous>1500)trimmed=true
      const round=n=>Math.round(n*10000)/10000
      cues.push({kind:p.kind,x:round(p.x),y:round(p.y),gap:Math.min(15,(at-previous)/100),...styling(p)})
      previous=at
    }
  }
}

// One pointer owns a gesture. A cancelled hold never fires on release.
export function bindGestures(canvas,options){
  let held
  function cancel(){
    if(!held)return
    cancelAnimationFrame(held.frame)
    held=null
    options.preview(null)
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!options.sky(e))return
    canvas.setPointerCapture(e.pointerId)
    const p=options.point(e)
    held={id:e.pointerId,p,x:e.clientX,y:e.clientY,start:performance.now(),drag:false}
    function charge(){
      if(!held||held.drag)return
      const value=Math.min(1,(performance.now()-held.start-230)/950)
      if(value>=0)options.preview(p,value)
      if(value<1)held.frame=requestAnimationFrame(charge)
    }
    charge()
  }
  canvas.onpointermove=e=>{
    if(held?.id!==e.pointerId)return
    const d=Math.hypot(e.clientX-held.x,e.clientY-held.y)
    if(!held.drag&&d>14){
      held.drag=true
      options.preview(null)
      options.fire(held.p,true)
    }
    if(!held||!held.drag||!options.sky(e))return
    const p=options.point(e)
    const start=held.p
    const count=Math.floor(Math.hypot(p.x-start.x,p.y-start.y)/.078)
    for(let i=1;held&&i<=count;i++){
      held.p={x:start.x+(p.x-start.x)*i/count,y:start.y+(p.y-start.y)*i/count}
      options.fire(held.p,true)
    }
  }
  canvas.onpointerup=e=>{
    if(held?.id!==e.pointerId)return
    const {drag,p,start}=held
    cancel()
    if(!drag&&options.sky(e)){
      const strength=Math.max(0,Math.min(1,(performance.now()-start-230)/950))
      options.fire(strength?{...p,power:1+Math.round(strength*45)/100}:p,false)
    }
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(held?.id===e.pointerId)cancel()}
  window.addEventListener('blur',cancel)
  return cancel
}
