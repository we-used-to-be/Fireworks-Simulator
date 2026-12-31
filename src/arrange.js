import {score,MAX_CUES,MAX_LIVE} from './director.js'
import {flightTime} from './profiles.js'

// Integer hundredths match the v1 director. All editing uses visible bloom
// time, but serialization always uses nonnegative gaps between launches.
export const tick=t=>Math.round(t*100)
export function timePoints(cues){
  let at=0
  return cues.map((cue,index)=>{
    at+=tick(cue.gap)
    return {cue,at,index,burst:at+tick(flightTime(cue.kind))}
  })
}

function pack(points){
  if(points.length>MAX_CUES)throw Error('超过 '+MAX_CUES+' 枚，请减少选区')
  const selection=[]
  let previous=0
  const rows=points.sort((a,b)=>a.at-b.at).map(({cue,at,selected},i)=>{
    const gap=(at-previous)/100
    if(gap<0)throw Error('升空时间不足，请把选区向后移')
    if(gap>15)throw Error('调整后发射间隔超过 15 秒，请缩短空隙')
    if(selected)selection.push(i)
    previous=at
    return {...cue,gap}
  })
  if(score(rows).conflict>=0)throw Error('同一时间超过 '+MAX_LIVE+' 枚，请让花阵错开')
  return {rows,selection}
}
export function relocate(cues,ids,offset,copy=false){
  const items=timePoints(cues),delta=tick(offset)
  const moved=items.filter(p=>ids.has(p.index)).map(p=>({...p,at:p.at+delta,selected:true}))
  return pack([...(copy?items:items.filter(p=>!ids.has(p.index))),...moved])
}
export function removeGroup(cues,ids){
  return pack(timePoints(cues).filter(p=>!ids.has(p.index)))
}
export function extractGroup(cues,ids){
  const items=timePoints(cues).filter(p=>ids.has(p.index))
  const origin=items[0]?.at
  return pack(items.map(p=>({...p,at:p.at-origin}))).rows
}
export function insertGroup(cues,group,when){
  const items=timePoints(group)
  const first=Math.min(...items.map(p=>p.burst))
  const shift=Math.max(0,tick(when)-first)
  return pack([...timePoints(cues),...items.map(p=>({...p,at:p.at+shift,selected:true}))])
}
export function mirrorGroup(cues,ids){
  const rows=cues.map((cue,i)=>ids.has(i)?{...cue,x:+(1-cue.x).toFixed(8)}:{...cue})
  return {rows,selection:[...ids]}
}

// One history per draft. Preview scrubbing and selection never enter it.
export function history(limit=60){
  const entries=[]
  let at=-1
  return {
    get canUndo(){return at>0},
    get canRedo(){return at>=0&&at<entries.length-1},
    remember(rows,selected,name,selection=selected<0?[]:[selected]){
      const value=JSON.stringify([name,rows])
      const entry={value,selected,selection:[...selection]}
      if(entries[at]?.value===value){entries[at]=entry;return}
      entries.splice(at+1)
      entries.push(entry)
      if(entries.length>limit)entries.shift()
      at=entries.length-1
    },
    move(direction){
      const item=entries[at+direction]
      if(!item)return
      at+=direction
      const [name,rows]=JSON.parse(item.value)
      return {name,rows,selected:item.selected,selection:[...item.selection]}
    }
  }
}
