// Keep each hint independent. An interrupted visit must not consume later tips.
const shown=new Set()
export function firstHint(topic){
  if(shown.has(topic))return false
  shown.add(topic)
  const key='afterglow.hint.v1.'+topic
  try{
    if(localStorage.getItem(key))return false
    localStorage.setItem(key,'1')
  }catch{/* Storage may be unavailable in an offline file. */}
  return true
}

export function viewerGuide(bar){
  const controller=new AbortController()
  const {signal}=controller
  const queue=[]
  let active,timer
  function dismiss(){
    controller.abort()
    clearTimeout(timer)
    active?.remove()
  }
  function next(){
    if(signal.aborted||active||document.hidden)return
    while(queue.length){
      const [topic,message]=queue.shift()
      if(!firstHint(topic))continue
      active=document.createElement('span')
      active.className='viewer-hint'
      active.dataset.topic=topic
      active.setAttribute('role','status')
      active.textContent=message
      bar.append(active)
      timer=setTimeout(()=>{
        active.remove();active=null
        next()
      },5000)
      break
    }
  }
  for(const event of ['pointerdown','keydown','click','pagehide'])
    window.addEventListener(event,dismiss,{capture:true,signal})
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)next()
    else if(active)dismiss()
  },{signal})
  return {
    start(name){
      queue.push(['opening','正在播放《'+name+'》 · 点天空加放烟花'])
      next()
    }

  }
}
