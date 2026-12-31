// Keep mute as the sound button's only click action. Hover and keyboard focus
// independently reveal the same persistent master-volume input.
export function bindVolumePopover(group,button,slider,output,wake){
  const update=()=>{
    output.value=slider.value+'%'
    slider.style.setProperty('--level',slider.value+'%')
  }
  let inside=false,suppressFocus=false
  const open=()=>{update();group.setAttribute('data-volume-open','');wake()}
  const close=()=>group.removeAttribute('data-volume-open')
  group.addEventListener('pointerenter',event=>{
    if(event.pointerType==='touch')return
    inside=true;open()
  })
  group.addEventListener('pointerleave',()=>{
    inside=false
    if(!group.contains(document.activeElement))close()
  })
  group.addEventListener('focusin',event=>{
    if(!suppressFocus&&(event.target===slider||event.target.matches(':focus-visible')))open()
  })
  group.addEventListener('focusout',event=>{
    if(!inside&&!group.contains(event.relatedTarget))close()
  })
  group.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!group.hasAttribute('data-volume-open'))return
    event.preventDefault();event.stopPropagation()
    suppressFocus=true;button.focus({preventScroll:true});suppressFocus=false
    close()
  })
  document.addEventListener('pointerdown',event=>{
    if(!group.contains(event.target)){inside=false;close()}
  },{passive:true})
  window.addEventListener('blur',()=>{inside=false;close()})
  slider.addEventListener('input',update)
  update()
}
