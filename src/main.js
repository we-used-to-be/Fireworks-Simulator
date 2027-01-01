import {bindVolumePopover} from './volumePopover.js'
import {bindViewerBar,viewerControlsEngaged} from './viewerBar.js'
import {previewFor} from './previews.js'
import {bindGestures,makeTake,pattern} from './gestures.js'
import {openPalette} from './palette.js'
import {MAX_CUES,availableScenes,liveLabel} from './format.js'
import {bindLibrary} from './library.js'
import {shellProfiles} from './profiles.js'
import {shoreline,places} from './content.js'
import {adaptive,frameLoop,idleTimer} from './adaptive.js'
import {createScene} from './scene.js'
import {clock,SHOW} from './show.js'
import {createAudio} from './sound.js'
import {aim,createDirector} from './director.js'
import {duration} from './scoreJson.js'
import {acts} from './repertoire.js'
import {festivals} from './festivals.js'
import {analyzeFile} from './rhythm.js'
import {bindOutput} from './output.js'
import {presentation,captionAlpha} from './presentation.js'
import {createComposer,preset,screenPoint} from './composer.js'

const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
const now=()=>performance.now()/1000
const test=new URLSearchParams(location.search).has('measure')
const events=[]
const timeline=clock()
const director=createDirector()
const audio=createAudio(timeline,test?e=>events.push(e):null,director.sounds)
const governor=adaptive()
let scene,hiddenPause=false,lost=false,manual=false,next=0,opening=false
const frames=frameLoop(()=>!manual&&!lost&&!document.hidden&&timeline.running,frame)
let target=preset(3),editor,wasRunning,pointTimer,messageTimer,output,initial
function dedication(value){
  initial=value
  const layer=$('dedication')
  layer.hidden=!value||!(value.title||value.date||value.credit)
  if(layer.hidden)return
  layer.querySelector('strong').textContent=value.title
  layer.querySelector('span').textContent=value.date
  layer.lastElementChild.textContent=value.credit
}
function tip(text,ms=1750){
  const box=$('message')
  box.textContent=text;box.hidden=false
  clearTimeout(messageTimer)
  messageTimer=setTimeout(()=>box.hidden=true,ms)
}
function point(p){
  target=p
  const marker=$('aim')
  marker.style.left=p.x*100+'%';marker.style.top=p.y*100+'%'
  marker.hidden=false
  clearTimeout(pointTimer)
  pointTimer=setTimeout(()=>marker.hidden=true,830)
}
let take,cancelGesture
const pending=[]
function record(){
  if(!take){
    take=makeTake()
    seek.disabled=chapters.disabled=$('skip').disabled=true
    $('record').setAttribute('aria-pressed','true')
    $('record').textContent='结束'
    tip('开始录制手动燃放 · V 结束并编辑')
  }else finishTake(true)
}
function finishTake(open=false){
  if(!take)return
  const {cues,trimmed}=take
  take=null
  seek.disabled=chapters.disabled=$('skip').disabled=false
  $('record').setAttribute('aria-pressed','false')
  $('record').textContent='录制'
  if(!cues.length){tip('未录到手动燃放');return}
  const name=trimmed?'即兴 · 长间隔缩至15秒':'即兴燃放'
  const sceneId=scene.place.id
  editor.load({name,scene:sceneId,cues,autoSave:true},open)
}
function editTake(){
  for(const card of document.querySelectorAll('dialog[open]:not(#scoreHub)'))card.close()
  if(take?.cues.length)return finishTake(true)
  if(take)finishTake()
  editor.toggle()
}
function fire(p,t){
  const result=director.add(p,t)
  if(result!=='ok'){
    tip(result==='reserved'?'为即将发射的烟花秀预留了名额':'已达到当前燃放上限，暂不能加放')
    return false
  }
  $('message').hidden=true
  if(!audio.status().state)listen()
  if(take){
    take.add(p,t)
    $('record').textContent='结束 '+take.cues.length
    if(take.cues.length===MAX_CUES)finishTake(true)
  }
  return true
}
function launch(p=target,single=false){
  if(editor?.busy||document.querySelector('dialog[open]'))return
  p={...p,kind:$('kind').value}
  if(editor.open)return editor.add(p)
  if(lost)return
  if(!timeline.running)resume()
  point({x:p.x,y:p.y})
  const power=p.power??Number($('power').value),trail=Number($('trail').value)
  if(power!==1)p.power=power
  if(trail!==1)p.trail=trail
  if($('dye').value)p.color=$('dye').value
  const t=timeline.read(now()),name=single?'single':$('pattern').value
  const stagger=name==='wave'||name==='stairs'
  for(const [i,shot] of pattern(name,p).entries()){
    if(stagger&&i){
      if(pending.length<director.limit)pending.push({shot,at:t+i*.24})
    }else if(!fire(shot,t)||editor.open)break
  }
  pending.sort((a,b)=>a.at-b.at)
  paint()
}
function changeMode(mode,rows){
  if(!director.play(mode,rows))return
  dedication(null)
  setChapters(null)
  replay()
  tip(mode==='free'?'自由燃放 · 点击天空或按 1–5':mode==='score'?'烟花秀循环中 · 可按 1–5 加放':'自动观赏 · '+$('tempo').selectedOptions[0].textContent)
}
function switchMode(){
  dedication(null)
  editor?.clearCurrent()
  setChapters(null)
  const mode=director.mode==='free'?'auto':'free'
  director.transition(mode,timeline.read(now()))
  controls();paint()
  tip(mode==='free'?'自由燃放 · 长按蓄力，拖动连发':'自动观赏 · 余烬散尽后接续')
}
function label(id,text,key){
  $(id).setAttribute('aria-label',text)
  $(id).title=text+' · '+key
}
const hide=idleTimer(()=>performance.now(),()=>{
  if(timeline.running&&!document.querySelector('dialog[open],#kindMenu:popover-open')&&!viewerControlsEngaged($('bar'))&&!$('soundGroup').hasAttribute('data-volume-open'))document.body.classList.add('quiet')
})
function visible(){
  if(document.body.classList.contains('quiet'))document.body.classList.remove('quiet')
  hide.touch(audio.muted?4150:2100)
}
function status(msg){
  $('status').hidden=!msg
  $('status').textContent=msg
}
const seek=$('seek'),chapters=$('chapters')
let chapterList=[],advancing=false
function setChapters(id){
  chapterList=acts[id]??[]
  chapters.replaceChildren(...chapterList.map(([at,title])=>new Option(title,at)))
  chapters.hidden=!chapterList.length
}
chapters.onchange=()=>{
  seek.value=chapters.value
  seek.oninput()
  chapters.blur()
}
async function advance(){
  if(advancing||editor.busy||editor.open||take)return
  advancing=true
  try{
    if(!await editor.advance()){
      $('skip').hidden=true
      tip('暂时无法切换，继续当前烟花秀')
    }
  }finally{advancing=false}
}
$('skip').onclick=advance
function progress(elapsed){
  const position=elapsed%director.period
  if(chapterList.length){
    const index=chapterList.findLastIndex(([at])=>at<=position)
    if(chapters.selectedIndex!==index)chapters.selectedIndex=index
  }
  if(!scrub)seek.value=position
  const time=duration(Math.floor(position))
  if($('elapsed').textContent!==time){
    $('elapsed').textContent=time
    seek.setAttribute('aria-valuetext',time)
  }
}
let scrub
seek.onpointerdown=e=>{
  if(scrub||e.button!==0||seek.disabled)return
  scrub={pointer:e.pointerId,running:timeline.running}
  if(scrub.running)stop()
}
seek.onkeydown=e=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1}[e.code]
  if(!step||seek.disabled)return
  e.preventDefault()
  seek.value=Number(seek.value)+step
  seek.oninput()
}
seek.oninput=()=>{
  const period=director.period
  const lap=Math.floor(timeline.read(now())/period)
  const position=lap*period+Math.min(Number(seek.value),period-.001)
  pending.length=0
  director.clearInserts()
  timeline.seek(now(),position)
  if(!scrub)audio.seek(position)
  paint()
}
function endScrub(e){
  if(!scrub||scrub.pointer!==e.pointerId)return
  const {running}=scrub
  scrub=null
  seek.blur()
  audio.seek(timeline.read(now()))
  if(running){
    if(document.hidden||lost)hiddenPause=true
    else resume()
  }
}
window.addEventListener('pointerup',endScrub)
window.addEventListener('pointercancel',endScrub)
function controls(){
  const scoring=director.mode==='score'
  document.body.classList.toggle('scoring',scoring)
  document.body.classList.toggle('free',director.mode==='free')
  $('transport').hidden=!scoring
  if(scoring){
    seek.max=director.period
    $('total').textContent=duration(director.period)
    progress(timeline.read(now()))
  }
  const order=editor?.playMode
  $('mode').textContent={auto:'自动',free:'自由',score:order==='sequence'?'顺序':order==='random'?'随机':'循环'}[director.mode]
  $('mode').title=director.mode==='free'?'切回自动观赏 · A':'切换到自由燃放 · A'
  $('pauseIcon').setAttribute('d',timeline.running?'M8 5v14M16 5v14':'M7 4l12 8-12 8Z')
  label('pause',timeline.running?'暂停':'继续','空格')
  $('soundText').textContent=audio.muted?'静音':'声音'
  $('sound').setAttribute('aria-pressed',String(!audio.muted))
  
  $('soundIcon').setAttribute('d',audio.muted?'M16 9l6 6m0-6-6 6':'M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14')
  label('sound',audio.muted?'开启声音':'静音','M')
  label('full',document.fullscreenElement?'退出全屏':'全屏','F')
  visible()
}
function stop(){
  timeline.stop(now());audio.pause();controls();frames.sync()
}
function resume(){
  timeline.resume(now());audio.resume();next=0;controls();frames.sync()
}
function toggle(){if(timeline.running)stop();else resume()}
function replay(){
  pending.length=0
  finishTake()
  director.reset()
  timeline.replay(now());audio.replay();next=0;controls();paint();frames.sync()
}
async function listen(){
  if(opening)return
  opening=true
  try{
    if(audio.muted)await audio.enable()
    else audio.mute()
    controls()
  }catch(e){
    status('声音加载失败，请重试')
    setTimeout(()=>status(''),3000);console.error(e)
  }finally{opening=false}
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{status('当前浏览器不支持全屏');setTimeout(()=>status(''),2300)}
}
function paint(){
  if(!scene||lost||output?.active)return
  const elapsed=timeline.read(now())
  const weather=$('reduced').checked?0:elapsed
  const waves=$('still').checked?0:$('reduced').checked?.28:1
  if(editor?.open){
    const {t,shots}=editor.preview()
    scene.draw(t,$('reduced').checked?0:t,waves,shots)
    return
  }
  if(director.mode==='score')progress(elapsed)
  if(initial&&!$('dedication').hidden){
    const [intro,outro]=captionAlpha(elapsed%director.period,director.period)
    const layer=$('dedication')
    layer.firstElementChild.style.opacity=initial.title||initial.date?intro:0
    layer.lastElementChild.style.opacity=outro
  }
  const live=director.active(elapsed)
  const count=live.length+'/'+director.limit
  if($('capacity').textContent!==count)$('capacity').textContent=count
  scene.draw(elapsed,weather,waves,live)
}
function resize(){
  if(output?.active||lost)return
  director.resize(innerWidth,innerHeight)
  const studio=editor?.open&&!$('studio').hidden
  document.body.classList.toggle('arranging',!!studio)
  let width=innerWidth,height=innerHeight
  if(studio){
    const room=Math.max(60,$('composer').getBoundingClientRect().top-16)
    width=Math.min(innerWidth,Math.round(room*16/9))
    height=Math.round(width*9/16)
    const style=document.body.style
    style.setProperty('--preview-w',width+'px')
    style.setProperty('--preview-h',height+'px')
    style.setProperty('--preview-top',Math.round((room+16-height)/2)+'px')
  }
  const ratio=studio?Math.max(devicePixelRatio,540/height):devicePixelRatio
  scene.resize(width*ratio,height*ratio,governor.level)
  $('resolution').textContent='渲染尺寸　'+canvas.width+' × '+canvas.height+
    (scene.u.detail.value?'　·　高负载':'')
  paint()
}
function frame(){
  const t=now()
  if(t<next-.002)return
  const at=timeline.read(t)
  if(director.mode==='score'&&at>=director.period&&!$('skip').hidden&&!take&&!editor.busy){
    advance()
    return
  }
  while(pending.length&&pending[0].at<=at)fire(pending.shift().shot,at)
  if(governor.tick(t))resize()
  else paint()
  next+=1/governor.fps
  if(next<t-.002)next=t+1/governor.fps
}
function fillFlowers(){
  for(const id of ['kind','stepKind']){
    const select=$(id),value=select.value
    const digits=document.createElement('optgroup')
    digits.label='数字烟花'
    digits.append(...Object.values(shellProfiles).filter(p=>p.digit!==undefined&&p.id===p.shape).map(p=>new Option(p.name,p.id)))
    select.replaceChildren(...Object.values(shellProfiles).filter(p=>p.digit===undefined||p.id!==p.shape).map(p=>new Option(p.name,p.id)),digits)
    if(shellProfiles[value])select.value=value
  }
  buildKindMenu()
}
function buildKindMenu(){
  const select=$('kind'),picker=$('kindPicker'),menu=$('kindMenu')
  menu.replaceChildren()
  for(const option of select.options){
    if(option.parentElement.tagName==='OPTGROUP'&&option===option.parentElement.firstElementChild){
      const label=document.createElement('div')
      label.className='kindMenuGroup';label.textContent=option.parentElement.label;menu.append(label)
    }
    const item=document.createElement('button')
    item.type='button';item.textContent=option.textContent;item.dataset.value=option.value
    item.setAttribute('role','option')
    item.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change'));menu.hidePopover();picker.focus({preventScroll:true})}
    menu.append(item)
  }
  syncKindMenu()
}
function syncKindMenu(){
  const select=$('kind')
  $('kindPicker').firstElementChild.textContent=select.selectedOptions[0]?.textContent||''
  for(const item of $('kindMenu').querySelectorAll('[role=option]'))item.setAttribute('aria-selected',String(item.dataset.value===select.value))
}
// Shared native listbox positioning for flower and settings selectors.
// Keep the selected button centred beneath/above its trigger, clamped only at
// the viewport edges. Above-placement is bottom-anchored to avoid a gap when
// a short list is smaller than its estimated max height.
function wireChoiceMenu(picker,menu,width,anchor=picker){
  picker.setAttribute('popovertarget',menu.id)
  const position=()=>{
    const rect=anchor.getBoundingClientRect(),below=innerHeight-rect.bottom-14,above=rect.top-14
    const desired=Math.min(320,innerHeight*.7,12+menu.children.length*40)
    const placeBelow=below>=desired||below>=above,available=Math.max(0,placeBelow?below:above)
    const w=Math.min(width,innerWidth-16)
    menu.style.width=w+'px'
    menu.style.maxHeight=Math.min(desired,available)+'px'
    menu.style.left=Math.max(8,Math.min((rect.left+rect.right-w)/2,innerWidth-w-8))+'px'
    menu.style.top=placeBelow?rect.bottom+6+'px':'auto'
    menu.style.bottom=placeBelow?'auto':innerHeight-rect.top+6+'px'
    menu.dataset.side=placeBelow?'below':'above'
  }
  menu.addEventListener('beforetoggle',e=>{if(e.newState==='open')position()})
  window.addEventListener('resize',()=>{if(menu.matches(':popover-open'))position()})
  menu.addEventListener('toggle',()=>{
    const open=menu.matches(':popover-open')
    picker.setAttribute('aria-expanded',String(open))
    if(open&&!menu.contains(document.activeElement)){const selected=menu.querySelector('[aria-selected=true],[aria-checked=true]');selected?.focus({preventScroll:true});selected?.scrollIntoView({block:'nearest'})}
  })
  const keyboard=e=>{
    e.stopPropagation()
    if(e.key==='Escape'){e.preventDefault();menu.hidePopover();picker.focus({preventScroll:true});return}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
    e.preventDefault()
    const items=[...menu.querySelectorAll('[role=option]:enabled,[role=menuitemradio]:enabled,[role=menuitem]:enabled')]
    if(!items.length)return
    let index=items.indexOf(document.activeElement)
    if(index<0)index=Math.max(0,items.findIndex(item=>item.getAttribute('aria-selected')==='true'||item.getAttribute('aria-checked')==='true'))
    const next=e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length
    items[next].focus()
  }
  menu.addEventListener('keydown',keyboard)
  // Native popover toggle is asynchronous. Escape or an arrow may arrive
  // while focus still rests on the invoker, before toggle selects an item.
  picker.addEventListener('keydown',e=>{if(menu.matches(':popover-open'))keyboard(e)})
}
function setupKindMenu(){
  wireChoiceMenu($('kindPicker'),$('kindMenu'),152)
}
// Keep the native select as the single source of truth for persistence and
// existing programmatic consumers, with an accessible choice menu.
function setupSettingsPicker(id){
  const select=$(id),picker=$(id+'Picker'),menu=$(id+'Menu')
  wireChoiceMenu(picker,menu,180)
  const sync=()=>{
    picker.querySelector('span').textContent=select.selectedOptions[0]?.textContent||''
    for(const item of menu.children)item.setAttribute('aria-selected',String(item.dataset.value===select.value))
  }
  const rebuild=()=>{
    menu.replaceChildren(...Array.from(select.options,option=>{
      const item=document.createElement('button')
      item.type='button';item.textContent=option.textContent;item.dataset.value=option.value
      item.setAttribute('role','option');item.disabled=option.disabled
      item.onclick=()=>{
        select.value=option.value;sync();menu.hidePopover();picker.focus({preventScroll:true})
        select.dispatchEvent(new Event('input'));select.dispatchEvent(new Event('change'))
      }
      return item
    }))
    sync()
  }
  select.addEventListener('input',sync);select.addEventListener('change',sync)
  menu.addEventListener('beforetoggle',e=>{if(e.newState==='open')sync()})
  rebuild()
  if(id==='programs')new MutationObserver(rebuild).observe(select,{childList:true,subtree:true,characterData:true})
  return sync
}
function setupSettingsControls(){
  const sync=[...['tempo','quality','programs','liveCapacity'].map(setupSettingsPicker)]
  const ranges=['master','effects','beds','musicLevel','wind']
  const syncRange=id=>{
    const input=$(id),min=Number(input.min||0),max=Number(input.max||100)
    input.style.setProperty('--level',((Number(input.value)-min)/(max-min)*100)+'%')
    $(id+'Value').textContent=input.value+'%'
  }
  for(const id of ranges)$(id).addEventListener('input',()=>syncRange(id))
  $('vol').addEventListener('input',()=>{$('master').value=$('vol').value;syncRange('master')})
  const refresh=()=>{sync.forEach(fn=>fn());ranges.forEach(syncRange)}
  refresh()
  return refresh
}
function preferences(){
  fillFlowers()
  const ids=['quality','tempo','liveCapacity','vol','beds','effects','musicLevel','soft','dim','reduced','still','living','wind']
  const key='afterglow.preferences.v1'
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  $('reduced').checked=motion.matches
  // A desktop gets a higher creative default; compact or low-memory devices stay conservative.
  $('liveCapacity').value=matchMedia('(pointer: coarse)').matches||innerWidth<760||(navigator.deviceMemory??8)<4?'18':'32'
  function apply(id){
    const values={}
    for(const k of ids)values[k]=$(k).type==='checkbox'?$(k).checked:$(k).value
    if(!id||id==='tempo'){
      director.tempo(values.tempo==='classic'?null:values.tempo)
      if(id&&director.mode==='auto'){
        const keepPaused=!timeline.running
        replay()
        if(keepPaused)stop()
      }
    }
    if(!id||id==='quality')governor.set(values.quality)
    if(!id||id==='liveCapacity'){const at=id?timeline.read(now()):undefined;director.setLiveLimit(values.liveCapacity,at);$('liveLimit').textContent=liveLabel(values.liveCapacity);if(id)audio.seek(at)}
    audio.level(values.vol/100)
    audio.tracks({fx:values.effects/100,bed:values.beds/100,musicLevel:values.musicLevel/100,soft:values.soft})
    const strength=values.wind/100
    scene.u.windLevel.value=strength
    scene.u.living.value=values.living&&!values.reduced
    audio.wind(strength,values.reduced)
    scene.u.softLight.value=+values.dim
    document.body.classList.toggle('still',values.reduced)
    if(id)try{localStorage.setItem(key,JSON.stringify(values))}catch{}
    if(id==='quality')resize()
    else if(id)paint()
  }
  let saved
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  for(const id of ids){
    const node=$(id),v=saved?.[id]
    if(node.type==='checkbox'&&typeof v==='boolean')node.checked=v
    if(id==='liveCapacity'&&v==='unlimited')node.value='128'
    else if(typeof v==='string'&&(node.type==='range'||[...node.options??[]].some(o=>o.value===v)))node.value=v
    node.oninput=()=>apply(id)
  }
  if(initial?.mode==='auto')$('tempo').value=initial.tempo
  motion.onchange=()=>{$('reduced').checked=motion.matches;apply('reduced')}
  apply()
}
let pendingPlace=0,changingPlace=false,scenePickerFromSettings=false
function selectedSceneId(){
  return scene.place.replacement??scene.place.id
}
function syncPlaceCard(){
  const value=scene.place
  $('places').querySelector('span').textContent=value.name
  $('places').setAttribute('aria-label','场景快速选择，当前 '+value.name)
  for(const item of $('sceneMenu').querySelectorAll('[role=menuitemradio]'))item.setAttribute('aria-checked',String(item.dataset.value===selectedSceneId()))
  const preview=$('scenePreview')
  if($('panel').open&&preview.dataset.scene!==value.id){
    preview.src=previewFor(value)
    preview.dataset.scene=value.id
  }
}
async function switchPlace(value){
  const order=++pendingPlace
  const unchanged=scene.place===value
  changingPlace=true
  try{if(!await scene.change(value)||order!==pendingPlace)return false}
  finally{if(order===pendingPlace)changingPlace=false}
  if(unchanged)return true
  if(value.replacement)tip('旧编排场景已下架，使用'+places.get(value.replacement).name+'播放',3800)
  director.surface(value.surface,timeline.read(now()),value.id)
  audio.scene(value)
  syncPlaceCard()
  for(const btn of $('destinations').children)btn.setAttribute('aria-pressed',String(btn.dataset.id===selectedSceneId()))
  if(!$('reduced').checked)canvas.animate([{opacity:.52},{opacity:1}],{duration:520,easing:'ease-out'})
  paint()
  return true
}
async function selectPlace(item){
  if(changingPlace)return
  const card=$('localSceneCard')
  card.setAttribute('aria-busy','true')
  $('scenePrev').disabled=$('sceneNext').disabled=$('places').disabled=true
  try{await switchPlace(item)}
  catch{tip('场景加载失败，已保留原景')}
  finally{card.removeAttribute('aria-busy');$('scenePrev').disabled=$('sceneNext').disabled=$('places').disabled=false}
}
// Keep full-resolution plates out of hidden DOM image decoders. Selecting a
// scene still loads its original texture, and opening the menu hydrates all cards.
function hydratePlaces(){
  for(const btn of $('destinations').children){
    const img=btn.firstElementChild
    if(!img.hasAttribute('src'))img.src=previewFor(places.get(btn.dataset.id))
  }
}
function listPlaces(){
  const box=$('destinations')
  box.replaceChildren()
  for(const item of availableScenes(places)){
    const btn=document.createElement('button')
    const img=new Image(),name=document.createElement('span')
    img.alt='';img.decoding='async'
    name.textContent=item.name
    btn.append(img,name);btn.dataset.id=item.id
    btn.setAttribute('aria-pressed',String(selectedSceneId()===item.id))
    btn.onclick=async()=>{
      $('scenery').close()
      try{await switchPlace(item)}catch{tip('场景加载失败，已保留原景')}
    }
    box.append(btn)
  }
  if($('scenery').open)hydratePlaces()
  $('sceneMenu').replaceChildren(...availableScenes(places).map(item=>{
    const button=document.createElement('button')
    button.type='button';button.textContent=item.name;button.dataset.value=item.id
    button.setAttribute('role','menuitemradio');button.setAttribute('aria-checked',String(selectedSceneId()===item.id))
    button.onclick=async()=>{
      $('sceneMenu').hidePopover();$('places').focus({preventScroll:true})
      await selectPlace(item)
    }
    return button
  }))
  const browse=document.createElement('button')
  browse.type='button';browse.textContent='浏览全部场景';browse.dataset.browse='true';browse.setAttribute('role','menuitem');browse.setAttribute('aria-haspopup','dialog')
  $('sceneMenu').append(browse)
}
function bind(){
  $('liveLimit').textContent=liveLabel($('liveCapacity').value)
  listPlaces()
  const library=bindLibrary({
    onImportScores:programs=>editor.addImportedShows(programs),
    refresh(){fillFlowers();listPlaces()},
    async play(program){
      if(program.scene&&!await switchPlace(places.get(program.scene)))return
      $('panel').close()
      editor.markProgram(program)
      changeMode('score',program.cues)
      if(!audio.status().state)listen()
    }
  })
  $('pickMusic').onclick=()=>$('musicFile').click()
  let analysis=0
  $('musicFile').onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    $('beatMusic').disabled=$('pickMusic').disabled=$('noMusic').disabled=true
    try{
      await audio.soundtrack(file)
      $('noMusic').hidden=false
      const request=++analysis
      const update=(pulse,text)=>{
        if(analysis!==request)return
        $('musicState').textContent=file.name+' · '+text
        editor.setMusic(pulse,text)
      }
      update(null,'正在分析节拍…')
      if(file.size>128*1024*1024||audio.trackDuration>1200)update(null,'音频较长，仅循环播放')
      else analyzeFile(file).then(p=>update(p,p.beats.length?'检测到 '+p.beats.length+' 个节拍':'未检测到明显节拍'),
        ()=>update(null,'无法分析节拍，仅循环播放'))
      controls()
    }catch{$('musicState').textContent=$('studioNote').textContent='音频加载失败，请检查格式或重选'}
    finally{$('beatMusic').disabled=$('pickMusic').disabled=$('noMusic').disabled=false}
  }
  $('noMusic').onclick=()=>{
    analysis++;editor.setMusic(null)
    audio.soundtrack(null)
    $('noMusic').hidden=true
    $('musicState').textContent='默认仅自然声 · 选择后仅本次循环播放'
  }
  const bar=$('bar'),transport=$('transport')
  const guide=bindViewerBar({bar,sound:$('soundGroup'),settings:$('settings'),fullscreen:$('full')})
    const positionCards=()=>document.documentElement.style.setProperty('--bar-stack',(bar.getBoundingClientRect().height+(transport.hidden?0:transport.getBoundingClientRect().height+8))+'px')
    const cardObserver=new ResizeObserver(positionCards);cardObserver.observe(bar);cardObserver.observe(transport)
    const cardIds=['scoreHub','scenery','panel','flowers','guide']
    for(const id of cardIds){
      const dialog=$(id)
      dialog.addEventListener('close',visible)
      dialog.addEventListener('focusin',()=>{for(const other of cardIds)if(other!==id&&$(other).open)$(other).close()})
    }
    const showCard=id=>{
      for(const other of cardIds)if(other!==id&&$(other).open)$(other).close()
      if($(id).open)$(id).close()
      else{if(id==='scenery')hydratePlaces();$(id).show();if(id==='panel'){syncPlaceCard();refreshSettings();$('panel').querySelector('.dialog-body').scrollTop=0}}
      visible()
    }
    $('sceneMenu').addEventListener('click',e=>{
      if(!e.target.closest('[data-browse]'))return
      $('sceneMenu').hidePopover()
      scenePickerFromSettings=$('panel').open
      showCard('scenery')
    })
  $('scenery').onclose=()=>{
    if(scenePickerFromSettings){
      scenePickerFromSettings=false
      if(!document.querySelector('dialog[open]')){
        $('panel').show()
        syncPlaceCard();refreshSettings()
        $('places').focus({preventScroll:true})
      }
    }
    visible()
  }
  async function stepPlace(delta){
    if(changingPlace)return
    const choices=availableScenes(places),at=choices.findIndex(item=>item.id===selectedSceneId())
    if(at<0||choices.length<2)return
    await selectPlace(choices[(at+delta+choices.length)%choices.length])
  }
  wireChoiceMenu($('places'),$('sceneMenu'),180)
  const refreshSettings=setupSettingsControls()
  const refreshPalette=['pattern','power','trail','dye'].map(setupSettingsPicker)
  $('flowers').addEventListener('close',()=>{
    for(const menu of $('flowers').querySelectorAll('.local-picker-menu:popover-open'))menu.hidePopover()
  })
  $('scenePrev').onclick=()=>void stepPlace(-1)
  $('sceneNext').onclick=()=>void stepPlace(1)
  editor=createComposer(()=>{
    cancelGesture()
    pending.length=0
    wasRunning=timeline.running
    stop()
    $('bar').inert=true;$('aim').hidden=true;$('message').hidden=true
    scene.draw(0,$('reduced').checked?0:timeline.read(now()),$('still').checked?0:$('reduced').checked?.28:1,[])
  },(rows,originalPlace)=>{
    // Hold input while the original scene is restored; a new editor must not capture a preview scene as its origin.
    $('bar').hidden=false
    if(document.body.classList.contains('arranging'))resize()
    if(rows){
      $('bar').inert=false
      changeMode('score',rows)
      if(!audio.status().state)listen()
      return
    }
    return switchPlace(places.get(originalPlace)).catch(()=>tip('未能恢复原场景，请重新选择')).finally(()=>{
      $('bar').inert=false
      if(wasRunning)resume()
      paint();visible()
    })
  },()=>scene.place,id=>switchPlace(places.get(id)),{
    removeImported:library.removeProgram,updateImported:library.updateProgram,repaint:paint,refreshControls:controls,
    async applyProgram(program,{play,advance,id}){
      // Keep the old show intact until the selected scene is successfully loaded.
      const bar=$('bar');bar.inert=true
      try{
        if(program.scene&&!await switchPlace(places.get(program.scene)))return false
        if(!director.play('score',program.cues))return false
        dedication(null)
        pending.length=0;finishTake()
        hiddenPause=play&&(document.hidden||lost)
        timeline.stop(now());timeline.seek(now(),0)
        audio.pause();audio.seek(0);next=0;setChapters(id)
        if(play&&!hiddenPause){
          resume()
          if(!advance&&!audio.status().state)listen()
        }else controls()
        paint();frames.sync()
        tip(play?program.name:'烟花秀已应用 · 点击继续播放')
        return true
      }finally{bar.inert=false}
    }
  })
  let playingBeforeSave=false
  output=bindOutput({scene,director,audio,initial,currentName:()=>editor.currentName??initial?.name,
    begin(){
      if(lost||changingPlace||editor.busy||editor.open||scrub||advancing||document.hidden)return
      if(take){tip('请先结束录制，再保存作品');return}
      for(const card of document.querySelectorAll('dialog[open]'))card.close()
      cancelGesture();playingBeforeSave=timeline.running
      stop()
      return timeline.read(now())
    },
    restore(){
      resize()
      if(playingBeforeSave){
        if(lost||document.hidden)hiddenPause=true
        else resume()
      }
      visible()
    }
  })
  new ResizeObserver(()=>{
    if(editor.open&&(!$('studio').hidden||document.body.classList.contains('arranging')))resize()
  }).observe($('composer'))
  for(const [id,action] of Object.entries({pause:toggle,again:replay,sound:listen,full:fullscreen,
    launch:()=>launch(),mode:switchMode,record,palette:()=>{if($('flowers').open){$('flowers').close();return}for(const id of cardIds)if($(id).open)$(id).close();refreshPalette.forEach(sync=>sync());openPalette($('reduced').checked)},edit:editTake,info:()=>showCard('guide')})){
    $(id).onclick=e=>{if(e.detail>0)e.currentTarget.blur();action()}
  }
  $('settings').onclick=e=>{if(e.detail)e.currentTarget.blur();showCard('panel')}
  $('helpQuick').onclick=()=>showCard('guide')
  $('panel').addEventListener('toggle',()=>$('settings').setAttribute('aria-expanded',String($('panel').open)))
  $('panel').onclose=()=>{
    if(!$('panel').open)for(const menu of $('panel').querySelectorAll('.local-picker-menu:popover-open'))menu.hidePopover()
    visible()
  }
  $('kind').onchange=syncKindMenu
  $('tryShell').onclick=()=>{$('flowers').close();launch(aim(.5,.30),true)}
  navigator.mediaDevices?.addEventListener('devicechange',audio.reconnect)
  $('master').value=$('vol').value
  $('master').oninput=e=>{$('vol').value=e.target.value;$('vol').dispatchEvent(new Event('input',{bubbles:true}))}
  bindVolumePopover($('soundGroup'),$('sound'),$('vol'),$('volumeQuickValue'),visible)
  $('guide').onclose=visible
  document.onfullscreenchange=controls
  document.addEventListener('pointerdown',visible,{passive:true})
  document.onpointermove=visible
  document.onfocusin=visible
  document.addEventListener('focusout',visible)
  document.addEventListener('close',visible,true)
  document.addEventListener('toggle',visible,true)
  document.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||editor.busy)return
    const card=document.querySelector('dialog[open]')
    if(card){
      if(e.code==='Escape'){
        e.preventDefault()
        const menu=card.querySelector('.local-picker-menu:popover-open')
        if(menu){menu.hidePopover();card.querySelector('[popovertarget="'+menu.id+'"]')?.focus({preventScroll:true})}
        else if(output.active)output.close()
        else card.close()
        visible()
      }
      return
    }
    if(e.code==='Escape'){
      cancelGesture()
      if(editor.open)editor.toggle()
      return
    }
    // Chromium can keep focus on the closed dialog for one animation frame.
    if(!e.target.closest('dialog:not([open])')){
      if(e.target.matches('select,input,textarea,[contenteditable]'))return
      if((e.code==='Space'||e.code==='Enter')&&e.target.matches('button'))return
    }
    if(e.code==='KeyE'){editTake();return}
    const digit=/^(Digit|Numpad)([1-5])$/.exec(e.code)
    if(digit){launch(preset(Number(digit[2])),true);return}
    if(editor.open)return
    if(e.code.startsWith('Arrow')){
      e.preventDefault()
      point(aim(target.x+({ArrowLeft:-.035,ArrowRight:.035}[e.code]||0),
        target.y+({ArrowUp:-.025,ArrowDown:.025}[e.code]||0)))
      return
    }
    const action={KeyQ:()=>$('palette').click(),KeyV:record,KeyD:output.open,Space:toggle,KeyP:toggle,KeyM:listen,KeyR:replay,KeyF:fullscreen,
      Enter:()=>launch(),NumpadEnter:()=>launch(),KeyA:switchMode,KeyS:()=>showCard('scenery'),
      KeyH:()=>{document.activeElement.blur();$('message').hidden=true;document.body.classList.toggle('quiet')}}[e.code]
    if(action){e.preventDefault();action()}
  }
  cancelGesture=bindGestures(canvas,{
    sky:e=>e.clientY/innerHeight<1-SHOW.horizon&&!editor.open&&!editor.busy&&!lost&&!document.querySelector('dialog[open]'),
    point:screenPoint,fire:launch,
    preview(p,charge){
      const marker=$('aim')
      marker.classList.toggle('charging',!!p)
      marker.style.transform=p?'translate(-50%,-50%) scale('+(1+charge*1.15)+')':''
      if(p){point(p);clearTimeout(pointTimer)}
      else marker.hidden=true
    }
  })
  canvas.onclick=e=>{
    visible()
    if(editor.busy)return
    const card=document.querySelector('dialog[open]')
    if(card){card.close();return}
    const viewport=canvas.getBoundingClientRect()
    if((e.clientY-viewport.top)/viewport.height<1-SHOW.horizon){
      if(editor.open||!e.detail)launch(screenPoint(e))
    }else if(!editor.open&&!audio.status().state)listen()
  }
  document.onvisibilitychange=()=>{
    if(document.hidden){cancelGesture();hiddenPause||=timeline.running;if(hiddenPause)stop()}
    else if(hiddenPause&&!lost){hiddenPause=false;resume()}
    frames.sync()
  }
  window.onresize=resize
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;hiddenPause||=timeline.running;stop();status('正在恢复湖面…')
    if(output.active)output.close()
    setTimeout(()=>{if(lost)fallback()},5000)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;canvas.style.visibility='';$('retry').hidden=true;status('');resize()
    if(hiddenPause&&!document.hidden){hiddenPause=false;resume()}
    frames.sync()
  })
  window.addEventListener('pagehide',e=>{
    if(!e.persisted){frames.dispose();hide.cancel();audio.close();scene.dispose()}
  })
  return guide
}
async function init(){
  let unreadable=false
  try{
    const data=JSON.parse($('presentation').textContent)
    if(data)dedication(presentation(data,places))
  }catch{unreadable=true}
  const opening=initial??festivals.find(p=>p.id==='mirror')
  scene=await createScene(canvas,places.get(opening.scene))
  preferences()
  setupKindMenu()
  director.surface(scene.place.surface,0,scene.place.id)
  audio.scene(scene.place)
  syncPlaceCard()
  if(opening.cues)director.play('score',opening.cues)
  if(initial?.title)document.title=initial.title+' · 烟花模拟器'
  resize()
  // Warm both geometries and all glow passes before starting the show clock.
  scene.draw(SHOW.burst+.5)
  scene.draw(0)
  const guide=bind()
  if(!initial){
    editor.markProgram(opening)
    setChapters(opening.id)
  }else if(initial.mode==='score')editor.load(initial,false)
  timeline.start(now());frame();frames.sync()
  $('bar').hidden=false;status('');controls()
  if(unreadable)tip('未能读取分享内容，已播放默认烟花秀',3950)
  else if(scene.place.replacement)tip('旧编排场景已下架，使用'+places.get(scene.place.replacement).name+'播放',3800)
  else if(!initial)guide.start(opening.name)
  if(test)window.study={switchPlace:id=>switchPlace(places.get(id)),scene,timeline,director,audio,events,render(t,w=1){manual=true;frames.sync();scene.draw(t,t,w)},auto(){manual=false;next=0;frames.sync()}}
}
function fallback(){
  canvas.style.visibility='hidden'
  document.body.style.background='center / cover no-repeat url('+shoreline.plate+')'
  $('retry').hidden=false
  $('retry').onclick=()=>location.reload()
  status('湖景暂时不可用，请检查浏览器硬件加速')
}
init().catch(e=>{console.error(e);fallback()})
