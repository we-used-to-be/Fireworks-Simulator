// Shared, declarative v1 format. Never pass user objects directly to rendering code.
import {builtInSceneIds,maxImportedScenes,sceneAliases} from './sceneCatalog.js'
export const VERSION=1
// Keep the online scheduler and safe default independent of authoring.
export const MAX_LIVE=18, MAX_CUES=480
export const LIVE_OPTIONS=['18','32','48','64','128']
export const liveLimit=value=>LIVE_OPTIONS.includes(String(value))?Number(value):MAX_LIVE
export const liveLabel=value=>liveLimit(value)+' 枚'
export const availableScenes=places=>Array.from(places.values()).filter(place=>!Object.hasOwn(sceneAliases,place.id))
// V1 retirement map: old saved cues and inherited shapes retain the same slots.
const retiredFlowers=new Map([['twinkle','peony'],['lotus','goldwillow'],['vortex','doublepeony'],['jellyfish','silverrain']])
export const currentKind=id=>retiredFlowers.get(id)??id
export const surfaces=['reeds','lake','salt','alpine','river','harbor','dry']
export function requireField(ok,path,help){
  if(!ok)throw Error(path+' · '+help)
}
function fields(value,path,keys){
  requireField(value&&typeof value==='object'&&!Array.isArray(value),path,'应为对象')
  for(const key of Object.keys(value))requireField(keys.includes(key),path+'.'+key.slice(0,40),'不支持此字段，请删除')
}
function number(v,p,min,max){
  requireField(Number.isFinite(v)&&v>=min&&v<=max,p,'请输入 '+min+' 至 '+max+' 的数字')
  return v
}
function vector(v,p,limits){
  requireField(Array.isArray(v)&&v.length===limits.length,p,'应有 '+limits.length+' 个数')
  return v.map((x,i)=>number(x,p+'['+i+']',...limits[i]))
}
function basic(v,p,keys){
  fields(v,p,['id','name',...keys])
  requireField(typeof v.id==='string'&&/^[a-z][a-z0-9-]{0,31}$/.test(v.id),p+'.id','用小写字母开头，可含数字和短横线，最多 32 位')
  requireField(typeof v.name==='string'&&v.name.trim()&&v.name.length<=20&&!/[<>\x00-\x1f]/.test(v.name),p+'.name','请提供 1–20 字的纯文本名称')
  return {id:v.id,name:v.name.trim()}
}
export function flowerSpec(v,shapes,p='flowers'){
  const item=basic(v,p,['shape','tint','tail'])
  const shape=currentKind(v.shape)
  requireField(typeof shape==='string'&&Object.hasOwn(shapes,shape),p+'.shape','选择内置花型')
  const base=shapes[shape]
  const tint=vector(v.tint??base.tint,p+'.tint',[[0,1],[0,1],[0,1]])
  requireField(Math.max(...tint)>=.25,p+'.tint','至少一个通道达到 0.25')
  return {...item,shape,tint,tail:number(v.tail??base.tail,p+'.tail',.04,1.8)}
}
export function sceneSpec(v,p='scenes'){
  const item=basic(v,p,['surface','plate','sound','moonU','horizonUV','bed','wave','focusU'])
  requireField(surfaces.includes(v.surface),p+'.surface','请选择已支持的水面或地面')
  for(const k of ['plate','sound'])if(k==='plate'||v[k]!==undefined){
    requireField(typeof v[k]==='string'&&v[k].length>0,p+'.'+k,'需要内置场景 ID 或同批文件名')
  }
  return {...item,surface:v.surface,plate:v.plate,sound:v.sound,
    moonU:v.moonU===-1?-1:number(v.moonU,p+'.moonU',0,1),
    horizonUV:number(v.horizonUV,p+'.horizonUV',.05,.55),
    wave:number(v.wave,p+'.wave',0,1.5),
    ...(v.focusU===undefined?{}:{focusU:number(v.focusU,p+'.focusU',.05,.95)}),
    bed:vector(v.bed??(v.surface==='dry'?[0,1,0,1.1,600]:[.5,1,.4,.7,700]),p+'.bed',[[0,1],[.5,1.5],[0,1],[0,2],[180,1800]])}
}
export function styling(c,p='cue'){
  const style={}
  if(c.power!==undefined)style.power=number(c.power,p+'.power',.65,1.45)
  if(c.trail!==undefined)style.trail=number(c.trail,p+'.trail',.5,1.5)
  if(c.color!==undefined){
    requireField(typeof c.color==='string'&&/^#[0-9a-f]{6}$/i.test(c.color),p+'.color','使用 #RRGGBB')
    style.color=c.color
  }
  return style
}
export function scoreSpec(v,slots,scenes,p='scores'){
  const item=basic(v,p,['scene','cues','description'])
  if(v.description!==undefined){
    requireField(typeof v.description==='string'&&v.description.length<=160&&!/[<>\x00-\x1f]/.test(v.description),p+'.description','使用不超过 160 字的纯文本简介')
    item.description=v.description.trim()
  }
  if(v.scene!==undefined)requireField(scenes.has(v.scene),p+'.scene','找不到场景 ID')
  requireField(Array.isArray(v.cues)&&v.cues.length>0&&v.cues.length<=MAX_CUES,p+'.cues','请编排 1–'+MAX_CUES+' 枚')
  const cues=v.cues.map((c,i)=>{
    const key=p+'.cues['+i+']'
    fields(c,key,['kind','x','y','gap','power','trail','color'])
    const kind=currentKind(c.kind)
    requireField(slots.has(kind),key+'.kind','找不到花型 ID')
    const gap=number(c.gap,key+'.gap',0,15)
    return {kind,x:number(c.x,key+'.x',.09,.91),y:number(c.y,key+'.y',.16,.48),gap,...styling(c,key)}
  })
  return {...item,scene:v.scene,cues}
}
export function parsePack(data,{shapes,profiles,places,programs}){
  fields(data,'模块',['version','credit','scenes','flowers','scores'])
  requireField(data.version===VERSION,'version','仅支持版本 1，原文件保持不变')
  requireField(typeof data.credit==='string'&&data.credit.trim()&&data.credit.length<=240,'credit','请注明作者与素材授权，最多 240 字')
  function section(name,max,parse,existing){
    const list=data[name]===undefined?[]:data[name]
    requireField(Array.isArray(list)&&list.length<=max,name,'需要数组，最多 '+max+' 项')
    const ids=new Set(existing)
    return list.map((v,i)=>{
      const path=name+'['+i+']',value=parse(v,path)
      requireField(!ids.has(value.id),path+'.id','ID 已存在，请改名或直接使用现有内容')
      ids.add(value.id)
      return value
    })
  }
  const slots=new Map(Object.entries(profiles).map(([id,p])=>[id,p.slot]))
  const flowers=section('flowers',8,(v,p)=>flowerSpec(v,shapes,p),[...slots.keys(),...retiredFlowers.keys()])
  for(const f of flowers)slots.set(f.id,shapes[f.shape].slot)
  const scenes=section('scenes',3,sceneSpec,[...places.keys(),...builtInSceneIds])
  const sceneIds=new Set([...places.keys(),...scenes.map(s=>s.id)])
  const scores=section('scores',8,(v,p)=>scoreSpec(v,slots,sceneIds,p),programs.keys())
  requireField(scenes.length+flowers.length+scores.length,'模块','请提供场景、花型或编排')
  // Built-in additions must not silently consume the user's six imported slots.
  const importedSceneCount=[...sceneIds].filter(id=>!builtInSceneIds.includes(id)).length
  requireField(importedSceneCount<=maxImportedScenes&&slots.size<=Object.keys(shapes).length+16&&programs.size+scores.length<=18,'模块','本次会话数量已满，请另开窗口')
  return {version:VERSION,credit:data.credit,flowers,scenes,scores}
}
