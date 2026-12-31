import {decodeDraft} from './director.js'
import {builtInSceneIds} from './sceneCatalog.js'
import {shapes} from './profiles.js'

const STORAGE='afterglow.studio.v1'
const validName=v=>typeof v==='string'&&v.length>=1&&v.length<=20&&!/[<>\x00-\x1f]/.test(v)
export const portable=(rows,scene)=>builtInSceneIds.includes(scene)&&rows.every(row=>Object.hasOwn(shapes,row.kind))
function restore(item){
  if(!validName(item.name)||!Array.isArray(item.cues))throw Error('invalid draft')
  const cues=decodeDraft(JSON.stringify({version:1,cues:item.cues}))
  return {name:item.name,cues}
}
function read(raw){
  const data=JSON.parse(raw)
  if(data.version!==1||!Array.isArray(data.drafts)||!Array.isArray(data.templates)||
    !Number.isSafeInteger(data.serial)||data.serial<0)throw Error('invalid format')
  const keys=new Set()
  const drafts=data.drafts.map(item=>{
    if(typeof item.key!=='string'||!/^draft:[1-9]\d*$/.test(item.key)||keys.has(item.key)||
      !(Number(item.key.slice(6))<=data.serial))throw Error('invalid key')
    const draft=restore(item)
    if(!portable(draft.cues,item.scene))throw Error('missing resources')
    keys.add(item.key)
    if(item.description!==undefined){
      if(typeof item.description!=='string'||item.description.length>160||/[<>\x00-\x1f]/.test(item.description))throw Error('invalid description')
      draft.description=item.description
    }
    return {...draft,scene:item.scene,key:item.key}
  })
  const templates=data.templates.map(item=>{
    const group=restore(item)
    if(!group.cues.length||!portable(group.cues,'reed-bank'))throw Error('invalid template')
    return group
  })
  return {serial:data.serial,drafts,templates}
}

// The original v1 draft has its own key. If another tab writes first or
// there is unreadable data, do not silently replace it with an empty list.
export function studioStore(storage){
  let raw=null,state={serial:0,drafts:[],templates:[]},locked=!storage
  try{
    raw=storage?.getItem(STORAGE)??null
    if(raw!==null)state=read(raw)
  }catch{locked=true}
  function write(next){
    if(locked)return false
    try{
      if(storage.getItem(STORAGE)!==raw){locked=true;return false}
      const text=JSON.stringify({version:1,...next})
      storage.setItem(STORAGE,text)
      state=next;raw=text
      return true
    }catch{return false}
  }
  return {
    get serial(){return state.serial},
    get drafts(){return state.drafts},
    get templates(){return state.templates},
    get locked(){return locked},
    put({key,name,description,scene,rows},serial){
      if(!portable(rows,scene)||!validName(name))return false
      const item={key,name,description,scene,cues:rows.map(row=>({...row}))}
      const drafts=state.drafts.slice()
      const i=drafts.findIndex(p=>p.key===key)
      if(i===-1)drafts.push(item)
      else drafts[i]=item
      return write({...state,serial,drafts})
    },
    remove(key){return write({...state,drafts:state.drafts.filter(p=>p.key!==key)})},
    addTemplate(name,cues){
      if(!validName(name)||!cues.length||!portable(cues,'reed-bank'))return false
      return write({...state,templates:[...state.templates,{name,cues}]})
    },
    removeTemplate(index){return write({...state,templates:state.templates.filter((_,i)=>i!==index)})}
  }
}
