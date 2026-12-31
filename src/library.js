import {parsePack,requireField,scoreSpec} from './format.js'
import {registerFlower,shapes,shellProfiles} from './profiles.js'
import {places} from './content.js'
import {trio,lakeside,volley} from './programs.js'
import {festivals,blossoms} from './festivals.js'
import {duration} from './scoreJson.js'
import {score} from './director.js'

const MiB=1024*1024
let memory=0
const programs=new Map()
// The @ prefix is outside the v1 module ID namespace.
const specials=new Map(festivals.map(p=>['@'+p.id,p]))
specials.set('@volley',{name:'十二枚齐放',cues:volley()})
specials.set('@blossoms',blossoms)
const slots=new Map(Object.entries(shapes).map(([k,v])=>[k,v.slot]))
for(const [id,name,cues] of [['trio','湖上三枚',trio()],['lakeside','湖上八枚',lakeside()]]){
  programs.set(id,scoreSpec({id,name,cues},slots,places))
}
function wav(data,name){
  const view=new DataView(data)
  const word=i=>view.getUint16(i,true),uint=i=>view.getUint32(i,true)
  const tag=i=>String.fromCharCode(...new Uint8Array(data,i,4))
  requireField(data.byteLength>=44&&tag(0)==='RIFF'&&tag(8)==='WAVE'&&tag(12)==='fmt '&&uint(16)===16&&word(20)===1&&word(34)===16,name,'请使用标准 16 位 PCM WAV')
  const n=word(22),rate=uint(24)
  requireField([1,2].includes(n)&&[44100,48000].includes(rate)&&word(32)===2*n,name,'需要 44.1 或 48 kHz 单声道或立体声')
  let i=36
  while(i+8<=data.byteLength&&tag(i)!=='data')i+=8+uint(i+4)+(uint(i+4)%2)
  requireField(i+8<=data.byteLength,name,'缺少 data 块')
  const frames=uint(i+4)/(n*2)
  requireField(Number.isInteger(frames)&&frames>=rate&&frames<=rate*30&&i+8+uint(i+4)<=data.byteLength,name,'请提供完整的 1–30 秒音频')
  const out=new AudioBuffer({numberOfChannels:n,length:frames,sampleRate:rate})
  for(let ch=0;ch<n;ch++){
    const arr=out.getChannelData(ch)
    for(let j=0;j<frames;j++)arr[j]=view.getInt16(i+8+2*(j*n+ch),true)/32768
  }
  return out
}
async function png(file){
  const view=new DataView(await file.slice(0,24).arrayBuffer())
  const name=file.name
  requireField(view.byteLength===24&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a&&view.getUint32(8)===13&&view.getUint32(12)===0x49484452,name,'需要有效的 PNG 文件头')
  const w=view.getUint32(16),h=view.getUint32(20)
  requireField(w>=320&&w<=2560&&h>=180&&h<=1440&&Math.abs(w/h-16/9)<.02,name,'请使用 16∶9 图片，320×180 到 2560×1440')
  // Decode before publication and flatten to a static PNG. Do not embed file URLs.
  let bitmap
  try{
    bitmap=await createImageBitmap(new Blob([file],{type:'image/png'}))
    requireField(bitmap.width===w&&bitmap.height===h,name,'尺寸不一致')
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    c.getContext('2d').drawImage(bitmap,0,0)
    return {plate:c.toDataURL('image/png'),bytes:4*w*h}
  }catch{throw Error(name+' · 图片损坏，请重新导出 PNG')}
  finally{bitmap?.close()}
}
async function stage(files){
  requireField(files.length>=1&&files.length<=7&&files.reduce((sum,f)=>sum+f.size,0)<=24*MiB,'文件','请选择 1–7 个文件，总计不超过 24 MiB')
  const byName=new Map(files.map(f=>[f.name,f]))
  const json=files.filter(f=>/\.json$/i.test(f.name))
  requireField(files.length===byName.size&&json.length===1&&json[0].size<=64*1024,'文件','需要一个不超过 64 KiB 的 JSON，文件名不能重复')
  const config=json[0]
  byName.delete(config.name)
  let data
  try{data=JSON.parse(await config.text())}catch{throw Error(config.name+' · 请检查 JSON 语法和 UTF-8 编码')}
  let pack
  try{pack=parsePack(data,{shapes,profiles:shellProfiles,places,programs})}
  catch(e){throw Error(config.name+' · '+e.message)}
  const consumed=new Set(),images=new Map(),sounds=new Map()
  let bytes=0
  function use(name,ext){
    const file=byName.get(name)
    requireField(file&&file.size<=8*MiB&&!/[\\/:]/.test(name)&&name.toLowerCase().endsWith(ext),name.slice(0,50),'请同时选择不超过 8 MiB 的 '+ext+' 文件')
    consumed.add(name)
    return file
  }
  for(const scene of pack.scenes){
    const {plate,sound}=scene
    if(places.has(plate))scene.plate=places.get(plate).plate
    else{
      if(!images.has(plate)){
        const picture=await png(use(plate,'.png'))
        images.set(plate,picture.plate)
        bytes+=picture.bytes+picture.plate.length
      }
      scene.plate=images.get(plate)
    }
    if(sound!==undefined){
      if(!sounds.has(sound)){
        const buffer=wav(await use(sound,'.wav').arrayBuffer(),sound)
        bytes+=buffer.numberOfChannels*buffer.length*4
        sounds.set(sound,buffer)
      }
      scene.buffer=sounds.get(sound)
    }
    requireField(bytes+memory<=48*MiB,'资源','本次窗口导入预算为 48 MiB，请缩小素材')
  }
  requireField(consumed.size===byName.size,'文件','请移除 JSON 未引用的附件')
  return {pack,bytes}
}
export function bindLibrary({refresh,play,onImportScores}){
  const $=id=>document.getElementById(id)
  const input=$('localFiles'),list=$('programs'),status=$('importState')
  const selected=()=>specials.get(list.value)??programs.get(list.value)
  list.onchange=()=>{
    const p=selected()
    $('runProgram').disabled=!p||!p.cues.length||score(p.cues).conflict>=0
    if(!p)return
    $('programInfo').textContent=[p.scene?places.get(p.scene).name:'当前湖岸',p.cues.length+' 枚',p.description??duration(score(p.cues).period)].join(' · ')
  }
  function refreshList(){
    list.replaceChildren(...Array.from(specials,([id,p])=>new Option(p.scene?duration(score(p.cues).period)+' · '+p.name:p.name,id)),
      ...Array.from(programs.values(),p=>new Option(p.name,p.id)))
    list.onchange()
  }
  refreshList()
  $('loadPack').onclick=()=>input.click()
  input.onchange=async()=>{
    const files=Array.from(input.files)
    input.value=''
    if(!files.length)return
    $('loadPack').disabled=true
    status.textContent='正在检查本地文件…'
    try{
      const {pack,bytes}=await stage(files)
      // No state changes before every reference, allocation and cue has passed.
      for(const f of pack.flowers)registerFlower(f)
      for(const place of pack.scenes)places.set(place.id,place)
      for(const p of pack.scores)programs.set(p.id,p)
      memory+=bytes
      refreshList()
      refresh()
      onImportScores(pack.scores)
      if(pack.scores.length){list.value=pack.scores[0].id;list.onchange()}
      if(pack.flowers.length)$('kind').value=pack.flowers[0].id
      const names=[...pack.scenes,...pack.flowers,...pack.scores].map(x=>x.name)
      status.textContent='已添加到本次窗口 · '+names.join('、')+'。场景从湖岸菜单选取。'
      const line=document.createElement('small')
      line.textContent=names.join('、')+' · '+pack.credit
      $('guideBody').append(line)
    }catch(e){status.textContent='未导入 · '+e.message}
    finally{$('loadPack').disabled=false}
  }
  $('runProgram').onclick=async()=>{
    const p=selected();if(!p||!p.cues.length||score(p.cues).conflict>=0)return
    try{await play({...p,cues:p.cues.map(row=>({...row}))})}
    catch{status.textContent='节目未启动，请检查场景资源。'}
  }
  return {
    removeProgram(id){
      if(programs.delete(id)){const previous=list.value;refreshList();if([...list.options].some(o=>o.value===previous)){list.value=previous;list.onchange()}}
    },
    updateProgram(id,p){
      const item=programs.get(id)
      if(item){Object.assign(item,p);if(list.value===id)list.onchange()}
    }
  }
}
