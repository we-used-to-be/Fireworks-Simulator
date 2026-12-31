import {timePoints,tick} from './arrange.js'
import {shellProfiles} from './profiles.js'

const $=id=>document.getElementById(id)
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const lane=cue=>shellProfiles[cue.kind].low?2:cue.y<=.3?0:1
const label=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const margin=12,height=124
const showcase=p=>p.burst/100+({jellyrise:2.85,supernova:2.56}[shellProfiles[p.cue.kind].shape]??.94)

// Canvas is viewport-sized even for an hour-long score. All interaction
// coordinates are CSS pixels. Offscreen ticks are never rasterized.
export function timelineView({choose,move,preview}){
  const track=$('tracks'),g=track.getContext('2d'),scroll=$('trackScroll')
  const slider=$('previewSeek'),zoom=$('zoom')
  let points=[],selected=new Set(),position=0,period=0,pulse=null,drag=null,enabled=true
  const scale=()=>5*2**(Number(zoom.value)/20)
  const xAt=t=>margin+t*scale()-scroll.scrollLeft
  const cursor=x=>clamp((x+scroll.scrollLeft-margin)/scale(),0,period)
  const stamp=()=>label(position)+'.'+String(tick(position)%100).padStart(2,'0')
  const active=()=>!$('studio').hidden&&!$('composer').hidden
  const toX=p=>xAt(p.burst/100+(drag?.type==='move'&&selected.has(p.index)?drag.delta:0))
  function paint(){
    if(!active())return
    const w=scroll.clientWidth,dpr=Math.min(2,devicePixelRatio)
    if(!w)return
    const rw=Math.round(w*dpr),rh=Math.round(height*dpr)
    if(track.width!==rw||track.height!==rh){
      track.width=rw;track.height=rh;track.style.width=w+'px'
    }
    g.setTransform(dpr,0,0,dpr,0,0)
    g.clearRect(0,0,w,height)
    g.font='11px system-ui';g.textBaseline='middle'
    const step=[.5,1,2,5,10,20].find(t=>t*scale()>=54)??30
    const first=Math.max(0,cursor(0)-step)
    for(let t=Math.floor(first/step)*step;t<cursor(w)+step;t+=step){
      const x=Math.round(xAt(t))
      g.fillStyle='#22344a';g.fillRect(x,0,1,height)
      g.fillStyle='#94afc9';g.fillText(label(t)+(t%1?'.5':''),x+4,11)
    }
    g.fillStyle='#22344a'
    for(let i=0;i<4;i++)g.fillRect(0,22+i*25,w,1)
    if(pulse){
      const {envelope,hz,beats}=pulse
      g.fillStyle='#71aeccab'
      for(let i=Math.floor(first*hz);i<Math.min(envelope.length,Math.ceil(cursor(w)*hz));i++){
        const a=Math.max(.3,Math.sqrt(envelope[i])*11)
        g.fillRect(Math.round(xAt(i/hz)),111-a,Math.ceil(scale()/hz),2*a)
      }
      for(const t of beats){
        if(t<first)continue
        if(t>cursor(w))break
        const x=Math.round(xAt(t))
        g.fillStyle='#ffe2a5a1';g.fillRect(x,99,1,24)
        if(scale()>24){g.fillStyle='#ffe2a520';g.fillRect(x,23,1,75)}
      }
    }else{
      g.fillStyle='#7e9ab4';g.fillText('选择本地配乐，显示波形和节拍',10,111)
    }
    for(const lit of [false,true])for(const p of points){
      if(selected.has(p.index)!==lit)continue
      const x=toX(p)
      if(x< -10||x>w+10)continue
      g.beginPath();g.arc(x,p.y,lit?5:3.8,0,2*Math.PI)
      g.fillStyle=p.tint;g.fill()
      if(lit){g.lineWidth=1.4;g.strokeStyle='#fff6d9';g.stroke()}
    }
    const x=Math.round(xAt(position))
    g.fillStyle='#f8db9c';g.fillRect(x,0,1,height)
    g.beginPath();g.moveTo(x-5,0);g.lineTo(x+5,0);g.lineTo(x,8);g.fill()
    if(drag?.type==='box'){
      const {x,y,endX,endY}=drag
      g.fillStyle='#ffe6b425';g.strokeStyle='#ffe6b4';g.lineWidth=1
      g.fillRect(x,y,endX-x,endY-y);g.strokeRect(x,y,endX-x,endY-y)
    }
  }
  function seek(t,reveal=true){
    position=tick(clamp(t,0,period))/100
    slider.value=position
    $('previewTime').value=stamp()
    if(reveal&&active()&&(xAt(position)<3||xAt(position)>scroll.clientWidth-3))
      scroll.scrollLeft=position*scale()-scroll.clientWidth*.4
    paint()
    preview(enabled&&active()?position:null)
  }
  function resize(){
    $('trackSpace').style.width=Math.max(scroll.clientWidth,period*scale()+2*margin)+'px'
    paint()
  }
  new ResizeObserver(resize).observe(scroll)
  scroll.onscroll=paint
  zoom.oninput=()=>{
    resize()
    scroll.scrollLeft=position*scale()-scroll.clientWidth*.4
    paint()
  }
  slider.oninput=()=>seek(Number(slider.value))
  $('previewToggle').onclick=()=>{
    enabled=!enabled
    $('previewToggle').setAttribute('aria-pressed',enabled)
    seek(position)
  }
  function locate(e){
    const r=track.getBoundingClientRect()
    return {x:e.clientX-r.left,y:e.clientY-r.top}
  }
  track.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||drag)return
    const {x,y}=locate(e)
    const hit=points.filter(p=>Math.hypot(x-toX(p),y-p.y)<10)
      .sort((a,b)=>Math.hypot(x-toX(a),y-a.y)-Math.hypot(x-toX(b),y-b.y))[0]
    const type=y<=22||y>97?'seek':hit?'move':'box'
    track.setPointerCapture(e.pointerId)
    drag={type,id:e.pointerId,x,y,endX:x,endY:y,delta:0}
    if(type==='seek')seek(cursor(x),false)
    else if(hit){
      const multi=e.ctrlKey||e.metaKey||e.shiftKey
      const ids=new Set(multi||selected.has(hit.index)?selected:[])
      if(multi&&ids.has(hit.index)&&ids.size>1)ids.delete(hit.index)
      else ids.add(hit.index)
      choose(ids)
      seek(showcase(hit),false)
    }
  }
  track.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const {x,y}=locate(e)
    drag.endX=x;drag.endY=y
    if(drag.type==='seek')seek(cursor(x),false)
    else{
      if(drag.type==='move'){
        drag.delta=Math.abs(x-drag.x)<3?0:tick((x-drag.x)/scale())/100
        $('previewTime').value=(drag.delta>0?'+':'')+drag.delta.toFixed(2)+'s'
      }
      paint()
    }
  }
  function finish(e){
    if(drag?.id!==e.pointerId)return
    const {type,x,y,endX,endY,delta}=drag
    drag=null
    $('previewTime').value=stamp()
    if(e.type==='pointerup'){
      if(type==='box'){
        const ids=points.filter(p=>between(toX(p),x,endX)&&between(p.y,y,endY)).map(p=>p.index)
        if(ids.length)choose(new Set(ids))
        else seek(cursor(endX),false)
      }else if(type==='move'&&delta)move(delta)
    }
    paint()
  }
  function between(v,a,b){return Math.min(a,b)<=v&&v<=Math.max(a,b)}
  track.onpointerup=track.onpointercancel=track.onlostpointercapture=finish
  scroll.onwheel=e=>{
    if(!e.deltaX&&scroll.scrollWidth>scroll.clientWidth){
      e.preventDefault();scroll.scrollLeft+=e.deltaY
    }
  }
  return {
    get position(){return position},
    select(ids){selected=ids;paint()},
    reset(cues,duration,ids,focusIndex,music){
      drag=null;selected=ids;pulse=music
      period=Math.max(1,duration,music?.seconds??0)
      slider.max=period
      points=timePoints(cues)
      const groups=new Map()
      for(const p of points){
        const key=p.burst+'-'+lane(p.cue)
        if(!groups.has(key))groups.set(key,[])
        groups.get(key).push(p)
        const color=shellProfiles[p.cue.kind].tint
        p.tint=p.cue.color??'rgb('+color.map(v=>Math.round(Math.sqrt(v)*255)).join(',')+')'
      }
      for(const group of groups.values())group.forEach((p,i)=>{
        p.y=35+lane(p.cue)*25+(i-(group.length-1)/2)*Math.min(8,14/group.length)
      })
      resize()
      seek(points[focusIndex]?showcase(points[focusIndex]):position)
    },
    stop(){drag=null;preview(null)}
  }
}
