import {previewFor} from './previews.js'
import {bindPoster} from './posters.js'
import {collection,nextKey} from './repertoire.js'
import {festivals} from './festivals.js'
import {duration,promptFor,readScore,SCORE_BYTES} from './scoreJson.js'
import {score} from './director.js'
import {shellProfiles} from './profiles.js'
import {places} from './content.js'
import {availableScenes,liveLimit,liveLabel} from './format.js'
import {firstHint} from './viewerHints.js'
import {horizontalWheelTarget} from './wheelScroll.js'

const $=id=>document.getElementById(id)
const rowsOf=p=>p.cues??p.rows
const keyOf=p=>p.key??'preset:'+p.id
const snapshot=(p,scene)=>({name:p.name,description:p.description,scene:p.scene??scene,cues:rowsOf(p).map(row=>({...row}))})
const fingerprint=(p,scene)=>JSON.stringify([keyOf(p),p.scene??scene,rowsOf(p)])
export function bindScoreHub(current,{currentScene,draftList,editDraft,newDraft,addDraft,removeDraft,editPreset,applyProgram,refreshControls}){
  const hub=$('scoreHub'),cards=$('showCards'),box=$('scoreText'),file=$('scoreFile')
  const importButton=$('loadScore'),apply=$('applyShow'),check=$('scoreCheck'),copy=$('copyState'),manual=$('manualPrompt')
  const menu=$('addMenu'),plus=$('addScore'),footer=$('hubFooter'),view=$('jsonView'),note=$('workspaceNote')
  cards.addEventListener('wheel',event=>{
    if(!event.cancelable)return
    const target=horizontalWheelTarget(event,cards.scrollLeft,cards.scrollWidth-cards.clientWidth,cards.clientWidth,parseFloat(getComputedStyle(cards).lineHeight)||16)
    if(target===undefined)return
    event.preventDefault()
    cards.scrollLeft=target
  },{passive:false})
  const filter=$('collection'),order=$('playOrder')
  let storage
  try{storage=localStorage}catch{}
  const persistent=key=>!/^draft:\d+$/.test(key)||!!draftList().find(p=>p.key===key)?.saved
  const saved=collection(storage,persistent)
  const entries=(type=filter.value)=>saved.list(type,[...festivals,...draftList()],keyOf)
  let playback=null
  let selected=null,currentShow=null,confirmDelete=null,applying=false
  const available=()=>entries().find(p=>keyOf(p)===selected)
  const sceneOf=p=>places.get(p.scene??currentScene())
  const canApply=p=>p&&rowsOf(p).length&&score(rowsOf(p)).conflict<0
  function closeMenu(){menu.hidden=true;plus.setAttribute('aria-expanded','false')}
  function selectionState(){
    const p=available()
    apply.disabled=applying||!canApply(p)
    if(!p)note.textContent=currentShow?'当前烟花秀保持不变':'选择卡片后可应用并停在开头'
    else if(!rowsOf(p).length)note.textContent='请编辑烟花秀，添加烟花后应用'
    else if(!canApply(p))note.textContent='此烟花秀同时燃放数量超限，请先编辑'
    else note.textContent='已选 '+p.name+(p.key?' · '+p.saveState:'')
    for(const card of cards.children){
      const checked=card.dataset.key===selected
      card.classList.toggle('selected',checked)
      card.querySelector('.showSelect').setAttribute('aria-pressed',String(checked))
    }
  }
  function choose(key){
    if(applying)return
    selected=key
    resetDelete()
    selectionState()
  }
  function resetDelete(){
    confirmDelete=null
    for(const card of cards.children){
      const btn=card.querySelector('.showDelete')
      if(btn){btn.textContent='删除';btn.classList.remove('confirm')}
    }
  }
  // Film strips are much larger than still previews. Load only visible cards
  // and a small margin for the next horizontal scroll.
  const films=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting||!target.isConnected)continue
      films.unobserve(target)
      bindPoster(target,target.firstElementChild,target.dataset.film)
    }
  },{root:cards,rootMargin:'0px 96px'})
  function render(reveal=false){
    films.disconnect()
    const oldScroll=cards.scrollLeft
    cards.replaceChildren()
    const list=entries()
    if(!list.some(p=>keyOf(p)===selected))selected=null
    const empty=$('emptyShows')
    empty.hidden=!!list.length
    empty.textContent=filter.value==='liked'?'点卡片的爱心收藏喜欢的烟花秀':'在全部烟花秀中点列表图标，按添加顺序连播'
    for(const [index,p] of list.entries()){
      const key=keyOf(p),preset=festivals.includes(p),place=sceneOf(p),rows=rowsOf(p)
      const card=document.createElement('article'),hit=document.createElement('button'),img=new Image()
      card.dataset.key=key;card.dataset.scene=place.id;card.className='showCard'
      hit.className='showSelect';hit.type='button';hit.setAttribute('aria-label','选择 '+p.name)
      hit.onclick=()=>choose(key)
      img.alt=place.name;img.draggable=false
      const thumb=document.createElement('div');thumb.className='showThumb';thumb.append(img)
      if(preset){
        thumb.dataset.film=p.id
        thumb.classList.add('film')
        films.observe(thumb)
      }else img.src=previewFor(place)
      if(currentShow?.fingerprint===fingerprint(p,currentScene())){
        const badge=document.createElement('span')
        badge.className='currentShow';badge.textContent='当前';thumb.append(badge)
      }
      const title=document.createElement('div'),titleGroup=document.createElement('div'),name=document.createElement('b'),time=document.createElement('time')
      title.className='showTitle';titleGroup.className='showName';name.textContent=p.name;name.title=p.name
      titleGroup.append(name)
      if(preset){
        const tag=document.createElement('span');tag.className='presetTag';tag.textContent='预设';titleGroup.append(tag)
      }
      time.textContent=rows.length?duration(score(rows).period):'0:00';title.append(titleGroup,time)
      const description=document.createElement('p')
      description.className='showDescription';description.textContent=p.description||place.name+' · '+(rows.length?rows.length+' 枚烟花':'暂无烟花，编辑后即可应用。')
      description.title=description.textContent
      hit.append(thumb,title,description)
      const marks=document.createElement('div')
      marks.className='marks'
      function action(name,label,icon,handler){
        const button=document.createElement('button')
        button.className=name;button.title=label;button.setAttribute('aria-label',label+' '+p.name)
        // Fixed, built-in icon paths only. Show names always use text/attribute APIs.
        button.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icon+'"/></svg>'
        button.onclick=handler
        marks.append(button)
        return button
      }
      function mark(type,verb,icon){
        const enabled=saved.has(type,key)
        const button=action('mark-'+type,(enabled?'取消':'')+verb,icon,()=>{
          const persisted=saved.toggle(type,key)
          render()
          if(!persisted||p.moduleId||!persistent(key))note.textContent='当前标记仅在本次窗口保留'
        })
        button.setAttribute('aria-pressed',String(enabled))
      }
      mark('liked','收藏','M12 20 4 12C-1 6 7 1 12 7c5-6 13-1 8 5Z')
      mark('queue','加入播放列表','M3 5h15M3 11h9m-9 6h7m7-4v8m-4-4h8')
      if(filter.value==='queue'&&index>0)
        action('moveLeft','在列表中前移','M20 12H4m6-6-6 6 6 6',()=>{
          saved.earlier(key,keyOf(list[index-1]));selected=key;render(true)
        })
      const actions=document.createElement('div'),edit=document.createElement('button')
      actions.className='showActions';edit.className='word showEdit'+(preset?' presetEdit':'');edit.textContent='编辑'
      edit.setAttribute('aria-label','编辑 '+p.name)
      if(key==='draft:local')edit.id='draftCard'
      edit.onclick=()=>{hub.close();preset?editPreset(p):editDraft(key)}
      const play=document.createElement('button')
      play.className='word playNow';play.setAttribute('aria-label','播放 '+p.name)
      play.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 4l13 8-13 8z" fill="currentColor"/></svg>播放'
      play.disabled=!canApply(p)
      play.onclick=()=>{choose(key);start(p,true)}
      actions.append(play,edit)
      if(!preset){
        const del=document.createElement('button');del.className='word showDelete';del.textContent='删除'
        del.setAttribute('aria-label','删除 '+p.name)
        del.onclick=()=>{
          if(confirmDelete!==key){resetDelete();confirmDelete=key;del.textContent='确认删除';del.classList.add('confirm');return}
          resetDelete()
          if(removeDraft(key)){saved.remove(key);if(selected===key)selected=null;render()}
        }
        actions.append(del)
      }
      card.append(hit,marks,actions)
      card.onclick=e=>{if(!e.target.closest('button'))choose(key)}
      cards.append(card)
    }
    cards.scrollLeft=oldScroll
    selectionState()
    if(reveal&&selected){
      const card=[...cards.children].find(c=>c.dataset.key===selected)
      card?.scrollIntoView({block:'nearest',inline:'nearest'})
    }
  }
  function resetCopy(){
    manual.hidden=true
    copy.textContent='包含 '+availableScenes(places).length+' 个场景、'+Object.keys(shellProfiles).length+' 种花型、时序规则和 JSON 示例。复制后发给 AI。'
  }
  function tab(json,reveal=false){
    if(!json)request++
    $('showsTab').hidden=!json
    $('hubTitle').textContent=json?'导入烟花秀':'烟花秀'
    plus.hidden=filter.hidden=json;closeMenu();resetDelete()
    $('emptyShows').hidden=true
    cards.hidden=json;view.hidden=!json;footer.hidden=json
    resetCopy()
    if(!hub.open)hub.show()
    if(!json)render(reveal)
  }
  $('closeHub').onclick=e=>{
    if(applying)return
    e.currentTarget.blur()
    hub.close()
  }
  $('showsTab').onclick=()=>tab(false)
  $('jsonTab').onclick=()=>tab(true)
  plus.onclick=()=>{resetDelete();menu.hidden=!menu.hidden;plus.setAttribute('aria-expanded',String(!menu.hidden))}
  hub.addEventListener('click',e=>{if(!e.target.closest('#addMenu,#addScore'))closeMenu()})
  hub.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!menu.hidden){e.preventDefault();e.stopPropagation();closeMenu();plus.focus()}
  })
  $('newScore').onclick=()=>{hub.close();newDraft()}
  filter.onchange=()=>{selected=null;cards.scrollLeft=0;resetDelete();render()}
  const open=()=>{
    selected=currentShow?.key??null
    if(!entries().some(p=>keyOf(p)===selected))filter.value='all'
    cards.scrollLeft=0
    tab(false,true)
    if(firstHint('shows')){
      const hint='点爱心收藏，也可播放或编辑'
      note.textContent=hint
      const listeners=new AbortController()
      const clear=()=>{
        clearTimeout(timer)
        listeners.abort()
        if(note.textContent===hint)selectionState()
      }
      const timer=setTimeout(clear,5000)
      for(const event of ['close','click','keydown'])hub.addEventListener(event,clear,{signal:listeners.signal})
    }
  }
  hub.addEventListener('close',()=>{if(!hub.open){films.disconnect();closeMenu();resetDelete();request++;validated=null;box.value='';validate()}})
  function nextProgram(){
    if(!playback||playback.order==='loop')return
    const list=entries(playback.type).filter(canApply)
    const key=nextKey(list.map(keyOf),currentShow?.key,playback.order)
    return list.find(p=>keyOf(p)===key)
  }
  async function start(p,play,advance=false){
    if(applying||!canApply(p))return false
    const data=snapshot(p,currentScene()),print=fingerprint(p,data.scene)
    applying=true;hub.inert=true;selectionState()
    try{
      if(await applyProgram(data,{play,advance,id:p.key?null:p.id})){
        if(!advance)playback={type:filter.value,order:order.value}
        currentShow={key:keyOf(p),name:p.name,fingerprint:print}
        $('skip').hidden=playback.order==='loop'||!entries(playback.type).some(item=>keyOf(item)!==currentShow.key&&canApply(item))
        refreshControls()
        if(!advance)hub.close()
        else if(hub.open&&!cards.hidden)render()
        return true
      }else note.textContent='应用失败，原烟花秀保持不变，请重试'
    }catch{
      note.textContent='场景加载失败，原烟花秀保持不变，请重试'
    }finally{applying=false;hub.inert=false;apply.disabled=!canApply(available())}
    return false
  }
  apply.onclick=()=>start(available(),false)
  $('promptLength').onchange=resetCopy
  $('copyPrompt').onclick=async()=>{
    const text=promptFor(places,currentScene(),$('promptLength').value,$('liveCapacity').value)
    try{
      await navigator.clipboard.writeText(text)
      manual.hidden=true
      copy.textContent='提示词已复制。发给 AI 后，把它返回的 JSON 粘贴到下方。'
    }catch{
      manual.value=text;manual.hidden=false;manual.focus();manual.select()
      copy.textContent='浏览器未允许自动复制。已选中提示词，请按 Ctrl+C 或长按复制。'
    }
  }
  let request=0,validated
  function state(message,warn=false){
    check.textContent=message
    check.classList.toggle('warn',warn)
    importButton.disabled=!validated
  }
  function validate(){
    request++
    validated=null
    if(!box.value.trim())return state('支持单场烟花秀（含 cues）或步骤数组，最大 128 KiB。')
    try{
      const p=readScore(box.value,places)
      const info=score(p.cues)
      validated=p
      state([p.name,p.scene?places.get(p.scene).name:'当前湖岸',duration(info.period),p.cues.length+' 枚','峰值 '+info.peak+' 枚',...(info.peak>liveLimit($('liveCapacity').value)?['当前上限 '+liveLabel($('liveCapacity').value)+'，播放时优先后续波次并缩减余烬或省略部分超额烟花']:[])].join(' · '))
    }catch(e){state(e.message,true)}
  }
  box.oninput=validate
  validate()
  $('chooseScore').onclick=()=>file.click()
  file.onchange=async()=>{
    const item=file.files[0]
    file.value=''
    if(!item)return
    const token=++request
    validated=null;state('正在读取烟花秀…')
    if(item.size>SCORE_BYTES)return state('文件不能超过 128 KiB',true)
    try{
      const text=await item.text()
      if(token!==request)return
      box.value=text;box.scrollTop=0;validate()
    }catch{if(token===request)state('文件读取失败，请重新选择',true)}
  }
  importButton.onclick=()=>{
    if(!validated)return
    filter.value='all'
    selected=addDraft({...validated,scene:validated.scene??currentScene()}).key
    box.value='';validate();tab(false,true)
  }
  $('exportJson').onclick=()=>{
    const data={version:1,...current()}
    const pretty=JSON.stringify(data,null,2)
    const json=new TextEncoder().encode(pretty).length>SCORE_BYTES?JSON.stringify(data):pretty
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
    link.download='烟花模拟器-烟花秀.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  return {open,close:()=>{if(!applying)hub.close()},get visible(){return hub.open},get applying(){return applying},
    advance:()=>start(nextProgram(),true,true),
    get currentName(){return currentShow?.name},
    get playMode(){return playback?.order??'loop'},
    saveMarks:saved.save,
    setCurrent(p,scene){playback=null;$('skip').hidden=true;currentShow={key:keyOf(p),name:p.name,fingerprint:fingerprint(p,scene)}},
    clearCurrent(){playback=null;$('skip').hidden=true;currentShow=null},refresh(){if(hub.open&&!cards.hidden)render()}}
}
