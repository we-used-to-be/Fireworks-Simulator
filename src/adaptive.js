// Inputs already include devicePixelRatio. Fixed detail modes supersample
// even on a 1x screen, with a ceiling for large or very wide displays.
export function renderSize(width,height,quality,limit){
  const scale=quality==='ultra'?2:quality==='high'?1.5:1
  const budget=quality==='ultra'?5120*2880:quality==='high'||quality==='export'?3840*2160:[2073600,1440000,921600][quality]
  const k=Math.min(scale,Math.sqrt(budget/(width*height)),limit/Math.max(width,height))
  return {w:Math.max(1,Math.round(width*k)),h:Math.max(1,Math.round(height*k)),detail:scale>1||quality==='export'}
}

// Use actual draw intervals. Keep transitions infrequent and never change show time.
export function adaptive(){
  let level=0,mode='auto',last,start,bad=0,good=0,changed=0
  let samples=[]
  function reset(){samples=[];last=start=undefined;bad=good=0}
  return {
    get level(){return mode==='high'||mode==='ultra'?mode:Math.min(level,2)},
    get fps(){return level===3?30:60},
    set(value){reset();mode=value;changed=0;level=({light:2,eco:3})[mode]??0},
    tick(t){
      if(mode!=='auto')return false
      if(last===undefined||t-last>1){reset();start=last=t;return false}
      samples.push(t-last);last=t
      if(t-start<2)return false
      const slow=samples.filter(s=>s>(level===3?.044:.023)).length/samples.length
      samples=[];start=t
      bad=slow>.05?bad+1:0
      good=slow<.01?good+1:0
      if(t-changed<8)return false
      const step=bad>=2&&level<3?1:good>=8&&level>0?-1:0
      if(!step)return false
      level+=step;changed=t;reset()
      return true
    }
  }
}

// At most one animation callback can be pending. Rendering events which do
// not advance show time (seek, resize, setting changes) still paint directly.
export function frameLoop(eligible,render,request=requestAnimationFrame,cancel=cancelAnimationFrame){
  let ticket=null,disposed=false
  function sync(){
    if(disposed||!eligible()){
      if(ticket!==null)cancel(ticket)
      ticket=null
    }else if(ticket===null)ticket=request(run)
  }
  function run(){
    ticket=null
    if(disposed||!eligible())return
    try{render()}finally{sync()}
  }
  return {sync,dispose(){disposed=true;sync()}}
}

// Pointer events may arrive much faster than animation frames. Extend one
// pending deadline instead of allocating and cancelling one timer per event.
export function idleTimer(now,run,schedule=setTimeout,cancel=clearTimeout){
  let ticket=null,deadline=0,due=0
  function arm(){
    due=deadline;ticket=schedule(wake,Math.max(0,due-now()))
  }
  function wake(){
    ticket=null
    if(now()<deadline)arm()
    else run()
  }
  return {touch(ms){
    deadline=now()+ms
    if(ticket===null)arm()
    else if(deadline<due){cancel(ticket);arm()}
  },cancel(){if(ticket!==null)cancel(ticket);ticket=null}}
}
