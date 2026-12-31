import {places} from './content.js'
import {portable} from './studioStore.js'
import {dimensions,inscribe,lettering,presentation,standalone} from './presentation.js'

const $=id=>document.getElementById(id)
const application=document.currentScript
function attribution(id){
  const node=$(id)
  if(!node)return ''
  return [node.textContent.trim(),...Array.from(node.querySelectorAll('a'),a=>a.href)].join(' ')
}
const png=canvas=>new Promise((resolve,reject)=>canvas.toBlob(
  blob=>blob?resolve(blob):reject(Error('图像生成失败，请降低分辨率')),'image/png'))
function save(blob,filename){
  const link=document.createElement('a')
  link.download=filename
  link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

// Export the pristine embedded template and current show, without requesting a server.
async function exportPage(data){
  return standalone(__LAKE_TEMPLATE__,application.textContent,data)
}

export function bindOutput({scene,director,audio,begin,restore,currentName,initial}){
  const panel=$('sharePanel'),proof=$('proof'),ctx=proof.getContext('2d',{alpha:false})
  const hint=$('shareHint'),state=$('shareState'),meter=$('encoding')
  const sound=$('soundMix'),start=$('clipStart'),length=$('clipLength')
  const source=document.createElement('canvas'),clean=source.getContext('2d',{alpha:false})
  const view=scene.renderer.domElement
  const buttons=[$('savePhoto'),$('saveMovie'),$('savePage')]
  let at=0,job=null,show,closeAfter=false
  if(initial){
    $('dedicate').value=initial.title
    $('occasion').value=initial.date
    $('signature').value=initial.credit
  }
  const words=()=>lettering({title:$('dedicate').value,date:$('occasion').value,credit:$('signature').value})
  const size=()=>dimensions($('aspect').value,$('pixels').value)
  function resize(w,h){
    scene.resize(w,h,'export')
    if(view.width!==w||view.height!==h)throw Error('设备无法以该分辨率绘制，请调低分辨率')
    director.resize(w,h)
  }
  function render(time,context){
    if(scene.gl.isContextLost())throw Error('设备正在恢复画面，请稍后重试')
    const still=$('reduced').checked
    scene.draw(time,still?0:time,$('still').checked?0:still?.28:1,director.active(time))
    context.drawImage(view,0,0)
  }
  function letteringPreview(){
    ctx.drawImage(source,0,0)
    inscribe(ctx,words())
  }
  function preview(){
    const {width,height}=size(),k=540/Math.min(width,height)
    source.width=proof.width=width*k
    source.height=proof.height=height*k
    resize(source.width,source.height)
    render(at,clean)
    letteringPreview()
    $('frameSize').textContent=scene.place.name+'　·　'+width+' × '+height+'　·　当前帧'
  }
  for(const id of ['aspect','pixels'])$(id).onchange=preview
  for(const id of ['dedicate','occasion','signature'])$(id).oninput=letteringPreview
  function setStart(){
    if(length.value==='full')start.value='head'
    start.disabled=director.mode==='free'||length.value==='full'
  }
  length.onchange=setStart
  function busy(active){
    $('exportFields').disabled=active
    for(const button of buttons)button.hidden=active
    $('cancelSave').hidden=!active
    meter.hidden=!active
    meter.value=0
  }
  function open(){
    if(job||panel.open)return
    const position=begin()
    if(position===undefined)return
    at=position;closeAfter=false
    panel.showModal()
    const mode=director.mode,sceneId=scene.place.id,cues=director.cues()
    show={mode,scene:sceneId,version:1,name:currentName(),tempo:$('tempo').value,cues}
    const allowed=mode!=='free'&&portable(cues,sceneId)
    $('savePage').disabled=!allowed
    $('saveMovie').disabled=!globalThis.VideoEncoder
    sound.querySelector('[value="music"]').disabled=!audio.canIncludeTrack
    sound.value=audio.muted?'silent':'effects'
    start.value='now'
    const full=length.querySelector('[value="full"]')
    full.disabled=full.hidden=mode!=='score'||director.period>301
    if(full.disabled&&length.value==='full')length.value='15'
    setStart()
    hint.textContent='PNG 保存当前帧。视频为 30 帧/秒 WebM，祝福语在片头，署名在片尾。'+
      (allowed?'网页从头播放本场，不含临时加放、其他草稿和本地配乐。':
        mode==='free'?'自由模式仅导出当前余焰。用 V 录制后播放，可分享整场网页。':'作品使用了本地素材，无法打包为独立网页。')
    state.textContent=globalThis.VideoEncoder?'':'此浏览器不支持逐帧视频导出，建议使用新版 Chrome 或 Edge'
    try{preview()}catch(e){state.textContent=e.message}
  }
  function cancel(){
    if(!job)return
    state.textContent='正在取消…'
    job.abort()
  }
  function close(){
    if(job){closeAfter=true;cancel()}
    else panel.close()
  }
  $('closeShare').onclick=close
  $('cancelSave').onclick=cancel
  panel.oncancel=e=>{e.preventDefault();close()}
  panel.onclose=()=>{show=null;restore()}
  async function run(type){
    if(job)return
    job=new AbortController()
    const {signal}=job
    busy(true)
    const text=words(),{width,height}=size()
    const title=(text.title||show.name||scene.place.name).replace(/[\\/:*?"<>|]/g,'_')
    const filename='烟花模拟器-'+title+'.'+type
    const canvas=document.createElement('canvas')
    try{
      let blob
      if(type==='html'){
        const data=presentation({...show,...text},places)
        state.textContent='正在打包离线网页…'
        blob=await exportPage(data,signal)
      }else{
        canvas.width=width;canvas.height=height
        const target=canvas.getContext('2d',{alpha:false,willReadFrequently:type==='webm'&&width*height>3000000})
        if(!target)throw Error('设备无法创建输出画布')
        resize(width,height)
        if(type==='png'){
          state.textContent='正在生成图片…'
          render(at,target);inscribe(target,text)
          blob=await png(canvas)
        }else{
          state.textContent='正在准备视频编码器…'
          const {encodeMovie}=await import('./movie.js')
          signal.throwIfAborted()
          const seconds=length.value==='full'?director.period:Number(length.value)
          const from=start.value==='head'?0:at
          const silent=sound.value==='silent'
          state.textContent=silent?'正在准备画面…':'正在混合声音…'
          const photo=attribution('credit-'+scene.place.id)
          const description=[text.date,photo&&'远景经裁切、调色和压缩。'+photo,
            !silent&&attribution('soundCredit')].filter(Boolean).join('\n')
          blob=await encodeMovie({canvas,seconds,signal,
            metadata:{title:text.title||'烟花模拟器',...(text.credit?{artist:text.credit}:{}),description},
            mix:silent?null:duration=>audio.offline(from,duration,sound.value==='music',signal,value=>{
              if(!signal.aborted)state.textContent='正在混合声音　'+Math.floor(value*100)+'%　·　可随时取消'
            }),
            draw(t,duration){
              render(from+t,target)
              inscribe(target,text,t,duration)
            },
            progress(value){
              meter.value=value
              const percent=Math.floor(value*100)
              state.textContent='正在逐帧导出　'+percent+'%　·　可随时取消'
              if(Math.round(value*seconds*30)%9===1)ctx.drawImage(canvas,0,0,proof.width,proof.height)
            }
          })
        }
      }
      signal.throwIfAborted()
      save(blob,filename)
      state.textContent='已生成 '+filename+' · '+(blob.size/1048576).toFixed(1)+' MiB'
    }catch(e){
      state.textContent=signal.aborted?'已取消，没有保存未完成的文件':e.message
    }finally{
      canvas.width=canvas.height=1
      job=null;busy(false)
      if(closeAfter||scene.gl.isContextLost())panel.close()
      else if(type!=='html')preview()
    }
  }
  buttons.forEach((btn,i)=>btn.onclick=()=>run(['png','webm','html'][i]))
  $('share').onclick=open
  return {open,close,get active(){return panel.open}}
}
