import {cue,aim,score,placement,MAX_CUES,selectScoreRows,scheduledAlive,scheduledFade,DRAFT_KEY,decodeDraft} from './director.js'
import {shellProfiles,lifetime,flightTime} from './profiles.js'
import {trio,lakeside} from './programs.js'
import {bindScoreHub} from './scoreHub.js'
import {duration} from './scoreJson.js'
import {liveLimit,liveLabel} from './format.js'
import {places} from './content.js'
import {history,relocate,mirrorGroup,extractGroup,insertGroup,removeGroup,timePoints} from './arrange.js'
import {studioStore,portable} from './studioStore.js'
import {timelineView} from './timelineView.js'
import {snapGroup,arrangeBeats} from './rhythm.js'

const $=id=>document.getElementById(id)
const slotNames=['左侧','左中','中间','右中','右侧']
const label=x=>slotNames[Math.min(4,Math.floor(5*x))]
const airTime=Number(flightTime().toFixed(2))
const seconds=n=>Number(n.toFixed(2))+' 秒'
export const preset=i=>aim(.16+(i-1)*.17,.304+(i%2)*.032)
export const screenPoint=e=>{
  const r=document.querySelector('body>canvas').getBoundingClientRect()
  return aim((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
}

export function createComposer(onOpen,onClose,currentPlace,preparePlace,{applyProgram,removeImported,updateImported,repaint,refreshControls}){
  let rows=[],selected=-1,saveState='',readOnly=false,stored=null
  const tray=$('composer'),gap=$('gap'),pins=$('markers'),steps=$('steps')
  let storage
  try{storage=localStorage}catch{}
  const workspace=studioStore(storage)
  const studio=$('studio'),templates=$('templates')
  let group=new Set(),previewAt=null,music=null,drawTicket=0,removeArmed=false
  const timeline=timelineView({
    choose(ids){select([...ids].at(-1),ids)},
    move:delta=>transform(()=>relocate(rows,group,delta)),
    preview(t){
      previewAt=t
      pins.hidden=t!==null
      if(!tray.hidden&&!drawTicket)drawTicket=requestAnimationFrame(()=>{
        drawTicket=0
        if(!tray.hidden)repaint()
      })
    }
  })
  try{
    const raw=localStorage.getItem(DRAFT_KEY)
    if(raw){rows=decodeDraft(raw);stored=JSON.parse(raw)}
    selected=rows.length-1
    saveState='本机草稿'
  }catch{
    readOnly=true
    saveState='仅本次有效'
  }
  // Imported edits live in separate tabs. Only the original draft may write v1 storage.
  const gapKey='afterglow.lastGap.v1'
  let lastGap=rows.length>1?rows.at(-1).gap:2.5
  try{
    const value=JSON.parse(localStorage.getItem(gapKey))
    if(Number.isFinite(value)&&value>=0&&value<=15)lastGap=value
  }catch{}
  const tabs=$('workspaces'),drafts=[{key:'draft:local',name:'我的烟花秀',rows,selected,saveState,lastGap,scene:places.has(stored?.scene)?stored.scene:undefined,deleted:stored?.deleted===true}]
  let active=0,plan=[],previewPlan,previewLimit,previewRows,originalPlace,closing=null,serial=workspace.serial
  // The card and the editor must use one current set of rows. Leave the
  // stored snapshot untouched until an edit is successfully persisted.
  for(const {cues,...draft} of workspace.drafts)drafts.push({...draft,rows:cues.map(row=>({...row})),
    selected:cues.length-1,saved:true,saveState:'已存本机',lastGap:cues.at(-1)?.gap??lastGap})
  const backdrop=()=>drafts[active].scene??originalPlace
  const sync=()=>Object.assign(drafts[active],{rows,selected,saveState})
  function resetTabs(){
    tabs.replaceChildren(...drafts.flatMap((d,i)=>d.deleted?[]:[new Option(d.name,i)]))
    tabs.value=String(active)
    tabs.hidden=tabs.options.length<2
    $('draftTitle').hidden=!tabs.hidden
    $('draftTitle').textContent=drafts[active].name
  }
  function previewPlace(){
    preparePlace(backdrop()).catch(()=>{
      if(!tray.hidden)$('editTip').textContent='场景预览失败，播放时将重试。'
    })
  }
  function switchDraft(index){
    sync()
    active=index
    const draft=drafts[active]
    rows=draft.rows;selected=draft.selected;saveState=draft.saveState
    group=new Set()
    resetTabs()
    render(false)
    if(!tray.hidden)previewPlace()
  }
  tabs.onchange=()=>switchDraft(Number(tabs.value))
  function addDraft(p){
    const draft={key:p.moduleId?'module:'+p.moduleId:'draft:'+(++serial),moduleId:p.moduleId,
      lastGap:p.cues.length>1?p.cues.at(-1).gap:lastGap,name:p.name,description:p.description,scene:p.scene??currentPlace().id,
      rows:p.cues.map(c=>({...c})),selected:p.cues.length?0:-1,saveState:'临时烟花秀'}
    if(p.autoSave&&!draft.moduleId&&portable(draft.rows,draft.scene)){
      draft.saved=workspace.put(draft,serial)
      draft.saveState=draft.saved?'已存本机':'仅本次有效'
    }
    drafts.push(draft);resetTabs()
    return draft
  }
  function load(p,shouldOpen=true){
    if(shouldOpen)openEdit()
    const draft=addDraft(p)
    if(shouldOpen)switchDraft(drafts.indexOf(draft))
    return draft
  }
  function removeDraft(key){
    sync()
    const index=drafts.findIndex(d=>d.key===key)
    if(index<0)return false
    const draft=drafts[index]
    if(draft.saved&&!workspace.remove(key)){
      $('workspaceNote').textContent='未能更新本机草稿，已保留原稿'
      return false
    }
    if(draft.moduleId)removeImported(draft.moduleId)
    if(!index){
      draft.deleted=true;draft.rows=[];draft.selected=-1
      if(!readOnly)try{localStorage.setItem(DRAFT_KEY,JSON.stringify({version:1,cues:[],deleted:true}))}catch{readOnly=true}
    }else drafts.splice(index,1)
    if(index===active){
      active=Math.max(0,drafts.findIndex(d=>!d.deleted))
      const next=drafts[active]
      rows=next.rows;selected=next.selected;saveState=next.saveState
    }else if(index&&index<active)active--
    resetTabs()
    return true
  }
  function createDraft(){
    if(drafts[0].deleted){
      openEdit()
      drafts[0].deleted=false;drafts[0].scene=currentPlace().id
      switchDraft(0);save()
    }else load({name:'自定义烟花秀 '+(serial+1),scene:currentPlace().id,cues:[]})
  }
  const hub=bindScoreHub(()=>({name:drafts[active].name,description:drafts[active].description,scene:backdrop()??currentPlace().id,cues:rows}),{
    currentScene:()=>currentPlace().id,
    draftList:()=>{sync();return drafts.filter(d=>!d.deleted)},
    editDraft:key=>{openEdit();switchDraft(drafts.findIndex(d=>d.key===key))},
    editPreset:p=>load({...p,name:p.name+' · 副本'}),
    addDraft,removeDraft,newDraft:createDraft,applyProgram,refreshControls
  })
  resetTabs()
  $('showPresets').onclick=async()=>{if(!tray.hidden)await close();hub.open()}
  function remember(){
    const draft=drafts[active]
    draft.history??=history()
    draft.history.remember(rows,selected,draft.name,group)
    $('undo').disabled=!draft.history.canUndo
    $('redo').disabled=!draft.history.canRedo
  }
  function save(){
    const draft=drafts[active]
    draft.unsaved=true
    if(active){
      if(draft.moduleId)updateImported(draft.moduleId,{name:draft.name,scene:draft.scene,cues:rows.map(row=>({...row})),description:draft.description})
      else if(portable(rows,draft.scene)){
        if(workspace.put({...draft,rows},serial)){
          const first=!draft.saved
          draft.saved=true;draft.unsaved=false;saveState='已存本机'
          if(first)hub.saveMarks()
        }else saveState='无法保存 · 请导出'
      }else saveState='引用本地模块 · 仅本次有效'
      return
    }
    if(!portable(rows,backdrop()??currentPlace().id)){saveState='引用本地模块 · 仅本次有效';return}
    if(!readOnly)try{
      draft.scene=backdrop()??currentPlace().id
      localStorage.setItem(DRAFT_KEY,JSON.stringify({version:1,cues:rows,scene:draft.scene}))
      draft.unsaved=false;saveState='已存本机'
    }catch{saveState='仅本次有效'}
  }
  const position=(pin,row)=>{
    pin.style.left=row.x*100+'%'
    pin.style.top=row.y*100+'%'
  }
  function updateSelection(){
    for(const container of [steps,pins]){
      Array.from(container.children).forEach((btn,i)=>{
        // In long shows only mark the flowers sharing the selected instant.
        if(container===pins&&plan.length>8){
          const t=plan[selected].at
          btn.hidden=plan[i].at>t||plan[i].at+lifetime(plan[i].kind)<=t
        }
        btn.classList.toggle('chosen',group.has(i))
        btn.setAttribute('aria-pressed',String(group.has(i)))
      })
    }
    $('earlier').disabled=selected<=0
    $('later').disabled=selected<0||selected===rows.length-1
    $('stepActions').hidden=selected<0
    $('removeStep').title=group.size>1?'移除所选 '+group.size+' 枚':'移除这一枚'
    for(const id of ['mirrorGroup','pickGroup','copyGroup','styleGroup','shiftBack','shiftNext','saveGroup'])$(id).disabled=!group.size
    $('snapBeat').disabled=!music?.beats.length||!group.size
    $('makeBeatShow').disabled=!music?.beats.length
    $('draftName').value=drafts[active].name
    $('draftName').disabled=!active||!!drafts[active].moduleId
    $('saveCopy').disabled=!rows.length||!portable(rows,backdrop()??currentPlace().id)
    if(!studio.hidden){
      timeline.select(group)
      $('studioNote').textContent=(group.size?'已选 '+group.size+' 枚 · ':'')+
        (music?music.beats.length+' 个节拍 · ':'')+'拖动标尺预览，框选后横拖可移时。关闭预览可拖动天空编号。'
    }
    $('together').hidden=selected<=0
    $('together').setAttribute('aria-pressed',String(selected>0&&rows[selected].gap===0))
    $('addStep').disabled=rows.length>=MAX_CUES
    const next=drafts[active].lastGap
    $('nextGap').textContent=!rows.length?'第一枚':!next?'同时触发':'间隔 '+seconds(next)
    if(selected<0)$('stepKind').value=drafts[active].kind??$('kind').value
    $('waitLabel').textContent=selected<=0?'开场':'间隔'
    gap.replaceChildren()
    const current=rows[selected]?.gap??drafts[active].opening??0
    const values=new Set([0,.25,.5,.75,1,1.25,1.5,2,2.5,3,airTime,3.5,4,4.5,5,6,7,8,9,9.5,10,12,15,current])
    for(const value of [...values].sort((a,b)=>a-b)){
      const text=value===0?(selected>0?'同时':'立即'):seconds(value)
      gap.add(new Option(text,value))
    }
    gap.value=String(current)
    if(selected<0)return
    if(!$('editTip').classList.contains('warn')){
      const low=shellProfiles[rows[selected].kind].low
      const followsAir=selected>0&&!shellProfiles[rows[selected-1].kind].low
      $('editTip').textContent=low&&followsAir?
        '贴水花立即绽放，间隔 '+seconds(airTime)+' 可与上一枚高空花同开':
        '点天空追加，拖动编号调整位置'
    }
    $('stepKind').value=rows[selected].kind
    revealSelection()
  }
  function revealSelection(){
    if(selected<0||tray.hidden)return
    const btn=steps.children[selected]
    if(btn.offsetLeft<steps.scrollLeft||btn.offsetLeft+btn.offsetWidth>steps.scrollLeft+steps.clientWidth)
      btn.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  new ResizeObserver(revealSelection).observe(steps)
  function select(i,ids=new Set([i])){selected=i;group=ids;remember();updateSelection()}
  function dragPin(pin,i){
    pin.onpointerdown=e=>{
      select(i,group.has(i)?group:new Set([i]));pin.setPointerCapture(e.pointerId)
      const start=[...group].map(j=>({j,...rows[j]}))
      const x=e.clientX,y=e.clientY,view=document.querySelector('body>canvas').getBoundingClientRect()
      pin.onpointermove=event=>{
        if(Math.hypot(event.clientX-x,event.clientY-y)<3)return
        const dx=(event.clientX-x)/view.width,dy=(event.clientY-y)/view.height
        for(const point of start){
          Object.assign(rows[point.j],aim(point.x+dx,point.y+dy))
          position(pins.children[point.j],rows[point.j])
          steps.children[point.j].title=stepTitle({...plan[point.j],x:rows[point.j].x})
        }
      }
      pin.onlostpointercapture=()=>{
        pin.onpointermove=null
        if(!start.some(p=>rows[p.j].x!==p.x||rows[p.j].y!==p.y))return
        save();remember();summary();updateSelection();refreshTimeline()
      }
    }
    pin.onclick=e=>{if(!e.detail)select(i)}
  }
  function summary(){
    const result=score(rows),{conflict}=result
    const capacity=$('liveCapacity').value,limited=result.peak>liveLimit(capacity)
    plan=result.rows
    $('saved').textContent=(rows.length?rows.length+' 枚 · '+duration(result.period)+' · ':'')+saveState
    $('exportJson').disabled=$('playScore').disabled=conflict>=0||!rows.length
    $('editTip').classList.toggle('warn',limited)
    $('editTip').textContent=limited?
      '预计峰值 '+result.peak+' 枚；当前播放上限 '+liveLabel(capacity)+'，超出的部分将省略，不影响编排保存。':
      rows.length?'点天空追加，拖动编号调整位置':'点天空放置第一枚，或从示例开始'
    return {plan,conflict}
  }
  function stepTitle(row){
    return label(row.x)+' · '+shellProfiles[row.kind].name+' · '+seconds(row.at)+'触发 · '+seconds(row.at+flightTime(row.kind))+'绽放'
  }
  function render(changed=true,ids){
    group=ids??new Set(selected<0?[]:[selected])
    if(changed)save()
    remember()
    steps.replaceChildren();pins.replaceChildren()
    const {plan,conflict}=summary()
    if(!rows.length)for(const [name,make] of [['试用三枚示例',trio],['湖上八枚',lakeside]]){
      const btn=document.createElement('button')
      btn.textContent=name
      btn.className='word sample'
      btn.onclick=()=>{
        rows=make()
        selected=0;render()
      }
      steps.append(btn)
    }
    plan.forEach((row,i)=>{
      const btn=document.createElement('button')
      btn.className='step'+(conflict===i?' conflict':'')
      const name=document.createElement('b')
      name.textContent=(i+1)+' · '+shellProfiles[row.kind].name
      const tint=shellProfiles[row.kind].tint
      btn.style.setProperty('--tint',row.color??'rgb('+tint.map(v=>Math.round(255*Math.sqrt(v))).join(',')+')')
      btn.title=stepTitle(row)
      const time=document.createElement('span')
      time.textContent=seconds(row.at)+(i&&row.gap===0?' 同时':'')
      btn.append(name,time)
      btn.onclick=e=>{
        const ids=new Set(e.ctrlKey||e.metaKey?group:[])
        if(e.shiftKey&&selected>=0)for(let j=Math.min(i,selected);j<=Math.max(i,selected);j++)ids.add(j)
        ids.add(i);select(i,ids)
      }
      steps.append(btn)
      const pin=document.createElement('button')
      pin.className='pin';pin.textContent=i+1
      pin.setAttribute('aria-label','位置 '+(i+1))
      position(pin,row);dragPin(pin,i);pins.append(pin)
    })
    updateSelection()
    refreshTimeline()
  }
  function refreshTimeline(focus=selected){
    if(!studio.hidden)timeline.reset(rows,score(rows).period,group,focus,music)
  }
  function notice(text){
    $(studio.hidden?'editTip':'studioNote').textContent=text
  }
  function transform(operation){
    try{
      const result=operation()
      rows=result.rows
      selected=result.selection[0]??Math.min(selected,rows.length-1)
      render(true,result.selection.length?new Set(result.selection):undefined)
      return true
    }catch(e){notice(e.message);return false}
  }
  function traverse(direction){
    const draft=drafts[active],entry=draft.history.move(direction)
    if(!entry)return
    rows=entry.rows;selected=entry.selected;draft.name=entry.name
    resetTabs();render(true,new Set(entry.selection))
  }
  $('undo').onclick=()=>traverse(-1)
  $('redo').onclick=()=>traverse(1)
  document.addEventListener('keydown',e=>{
    if(tray.hidden||document.querySelector('dialog[open]')||e.target.matches('input,textarea,select'))return
    if(!(e.ctrlKey||e.metaKey)||!['KeyY','KeyZ'].includes(e.code))return
    e.preventDefault()
    traverse(e.code==='KeyY'||e.shiftKey?1:-1)
  })
  $('timelineMode').onclick=()=>{
    studio.hidden=!studio.hidden
    $('timelineMode').setAttribute('aria-pressed',!studio.hidden)
    $('timelineMode').textContent=studio.hidden?'时间轴':'逐枚编辑'
    $('sequence').hidden=!studio.hidden
    if(studio.hidden)timeline.stop()
    updateSelection();refreshTimeline()
  }
  $('draftName').onchange=e=>{
    const name=e.target.value.trim(),draft=drafts[active]
    if(!name||/[<>\x00-\x1f]/.test(name)){
      e.target.value=draft.name;notice('请填写 1–20 字的纯文本名称');return
    }
    draft.name=name;resetTabs();render(true,group)
  }
  $('saveCopy').onclick=()=>{
    const draft=drafts[active]
    load({name:draft.name.slice(0,15)+' · 副本',scene:backdrop(),cues:rows,description:draft.description,autoSave:true})
  }
  $('mirrorGroup').onclick=()=>transform(()=>mirrorGroup(rows,group))
  const styleDialog=$('styleDialog')
  const styleFields=[['groupPower','power','power'],['groupTrail','trail','trail'],['groupDye','dye','color']]
  $('styleGroup').onclick=()=>{
    $('styleCount').textContent='调整所选 '+group.size+' 枚'
    for(const [id,source,key] of styleFields){
      const box=$(id),values=new Set([...group].map(i=>rows[i][key]??(key==='color'?'':1)))
      box.replaceChildren(...Array.from($(source).options,o=>new Option(o.text,o.value)))
      const value=[...values][0]
      const current=[...box.options].find(o=>key==='color'?o.value===value:Number(o.value)===value)
      if(values.size>1||!current){
        box.add(new Option(values.size>1?'多种 · 保持原样':String(value),'keep'),0)
        box.value='keep'
      }else box.value=current.value
    }
    styleDialog.returnValue=''
    styleDialog.showModal()
  }
  styleDialog.onclose=()=>{
    if(styleDialog.returnValue!=='confirm')return
    for(const [id,,key] of styleFields){
      const value=$(id).value
      if(value==='keep')continue
      for(const i of group){
        if(!value||value==='1')delete rows[i][key]
        else rows[i][key]=key==='color'?value:Number(value)
      }
    }
    render(true,group)
  }
  $('shiftBack').onclick=()=>transform(()=>relocate(rows,group,-.1))
  $('shiftNext').onclick=()=>transform(()=>relocate(rows,group,.1))
  $('copyGroup').onclick=()=>transform(()=>{
    const times=[...group].map(i=>plan[i].at)
    return relocate(rows,group,Math.max(...times)-Math.min(...times)+Math.max(1,drafts[active].lastGap),true)
  })
  $('pickGroup').onclick=()=>{
    const points=timePoints(rows),instant=points[selected].burst
    select(selected,new Set(points.filter(p=>p.burst===instant).map(p=>p.index)))
  }
  $('addToStudio').onclick=()=>$('addStep').click()
  $('beatMusic').onclick=()=>$('musicFile').click()
  $('snapBeat').onclick=()=>transform(()=>relocate(rows,group,snapGroup(rows,group,music.beats)))
  $('makeBeatShow').onclick=()=>{
    try{
      const cues=arrangeBeats(music.beats)
      load({name:'随拍编排 '+(serial+1),scene:backdrop(),cues,autoSave:true})
      notice('已在独立草稿中按节拍编排 '+cues.length+' 枚。原稿保持不变。')
    }catch(e){notice(e.message)}
  }
  function refreshTemplates(){
    const items=workspace.templates.map((p,i)=>new Option(p.name,i))
    templates.replaceChildren(...(items.length?items:[new Option('花阵模板','')]))
    $('insertGroup').disabled=$('removeGroup').disabled=templates.disabled=!items.length
    removeArmed=false;$('removeGroup').textContent='×'
  }
  refreshTemplates()
  const dialog=$('templateDialog')
  $('saveGroup').onclick=()=>{
    $('templateName').value='花阵 '+(workspace.templates.length+1)
    dialog.returnValue=''
    dialog.showModal()
    $('templateName').select()
  }
  dialog.onclose=()=>{
    if(dialog.returnValue!=='confirm')return
    try{
      const name=$('templateName').value.trim()
      if(!workspace.addTemplate(name,extractGroup(rows,group)))return notice('未能保存花阵，请检查名称、本机存储或导入的花型')
      refreshTemplates();templates.selectedIndex=workspace.templates.length-1;notice('花阵已存本机，拖动标尺后可插入')
    }catch(e){notice(e.message)}
  }
  $('insertGroup').onclick=()=>transform(()=>insertGroup(rows,workspace.templates[templates.selectedIndex].cues,timeline.position))
  templates.onchange=()=>{removeArmed=false;$('removeGroup').textContent='×'}
  $('removeGroup').onclick=()=>{
    if(!removeArmed){removeArmed=true;$('removeGroup').textContent='确认';return}
    if(workspace.removeTemplate(templates.selectedIndex))refreshTemplates()
    else notice('删除失败，已保留原花阵')
  }
  $('removeGroup').onblur=templates.onchange
  function swap(d){
    const j=selected+d
    if(!rows[j]||selected<0)return
    // Exchange the positions without changing the times of the two beats.
    const a=rows[selected],b=rows[j]
    rows[selected]={...b,gap:a.gap};rows[j]={...a,gap:b.gap}
    selected=j;render()
  }
  function close(play=false){
    if(closing)return closing
    tray.hidden=true;pins.replaceChildren()
    timeline.stop()
    if(play){sync();hub.setCurrent(drafts[active],backdrop())}
    closing=Promise.resolve(onClose(play?rows.map(row=>({...row})):null,originalPlace)).finally(()=>{closing=null})
    return closing
  }
  $('closeEdit').onclick=()=>close()
  $('playScore').onclick=async()=>{
    const draft=drafts[active]
    if(backdrop()!==currentPlace().id){
      try{
        if(!await preparePlace(backdrop()))return
      }catch{
        $('editTip').textContent='场景加载失败，请重试。编排已保留。'
        return
      }
    }
    if(!tray.hidden&&draft===drafts[active]&&!$('playScore').disabled)close(true)
  }
  $('earlier').onclick=()=>swap(-1)
  $('later').onclick=()=>swap(1)
  $('removeStep').onclick=()=>{
    if(group.size>1)return transform(()=>removeGroup(rows,group))
    rows.splice(selected,1);selected=Math.min(selected,rows.length-1);render()
  }
  $('stepKind').onchange=e=>{
    drafts[active].kind=e.target.value
    if(selected>=0){for(const i of group)rows[i].kind=e.target.value;render(true,group)}
    e.target.blur()
  }
  function changeGap(value){
    const draft=drafts[active]
    if(value>0)draft.spaced=value
    draft.lastGap=value
    if(!active&&!readOnly)try{localStorage.setItem(gapKey,String(value))}catch{}
    if(selected<0)draft.opening=value
    else rows[selected].gap=value
    render(selected>=0)
  }
  gap.onchange=()=>{changeGap(Number(gap.value));gap.blur()}
  $('together').onclick=()=>changeGap(rows[selected].gap===0?(drafts[active].spaced??2.5):0)
  function add(point){
    if(rows.length>=MAX_CUES){$('editTip').textContent='已满 '+MAX_CUES+' 枚，移除一枚后可继续添加。';return}
    const draft=drafts[active]
    const wait=rows.length?draft.lastGap:draft.opening??0
    rows.push(cue(point.x,point.y,wait,$('stepKind').value))
    selected=rows.length-1;render()
  }
  // Spread a full chord over the sky before reusing a point.
  const points=[[.5,.23],[.3,.28],[.7,.28],[.13,.32],[.87,.32],
    [.5,.43],[.37,.42],[.63,.42],[.23,.45],[.77,.45],[.1,.46],[.9,.46],
    [.2,.18],[.8,.18],[.4,.18],[.6,.18],[.4,.33],[.6,.33]]
  $('addStep').onclick=()=>{
    const [x,y]=points[rows.length%points.length]
    add({x,y})
  }
  steps.onwheel=e=>{
    if(!e.deltaX&&e.deltaY&&steps.scrollWidth>steps.clientWidth){
      e.preventDefault()
      steps.scrollLeft+=e.deltaY
    }
  }
  function openEdit(){
    if(!tray.hidden)return
    for(const card of document.querySelectorAll('dialog[open]'))card.close()
    originalPlace=currentPlace().id
    onOpen();tray.hidden=false;render(false)
  }
  return {
    load,openEdit,
    preview(){
      if(previewAt===null)return {t:0,shots:[]}
      const t=previewAt
      const limit=liveLimit($('liveCapacity').value)
      if(previewPlan!==plan||previewLimit!==limit){
        previewPlan=plan;previewLimit=limit;previewRows=selectScoreRows(plan,limit)
      }
      const shots=previewRows.filter(p=>scheduledAlive(p,t))
        .map(p=>({...p,...placement(p,16/9),planned:true,age:t-p.at-flightTime(p.kind),
          ...(p.retireAt===undefined?{}:{fade:scheduledFade(p,t)})}))
      return {t,shots}
    },
    setMusic(pulse,message){
      music=pulse
      if(!tray.hidden){updateSelection();refreshTimeline();if(message)$('studioNote').textContent=message}
    },
    get open(){return !tray.hidden},
    get currentName(){return hub.currentName},
    get playMode(){return hub.playMode},
    get busy(){return !!closing||hub.applying},
    get hasTemporaryShows(){
      sync()
      return drafts.some((d,i)=>!d.deleted&&(d.unsaved||i>0&&!d.saved&&d.rows.length>0))
    },
    addImportedShows(programs){for(const p of programs)addDraft({...p,moduleId:p.id});hub.refresh()},
    clearCurrent:hub.clearCurrent,advance:hub.advance,
    markProgram(p){
      const draft=drafts.find(d=>d.moduleId&&d.moduleId===p.id)
      if(draft)hub.setCurrent({...p,key:draft.key},p.scene??currentPlace().id)
      else if(p.id)hub.setCurrent(p,p.scene??currentPlace().id)
      else hub.clearCurrent()
    },
    toggle(){
      if(closing)return
      if(!tray.hidden)return close()
      if(hub.visible)return hub.close()
      hub.open()
    },
    add
  }
}
