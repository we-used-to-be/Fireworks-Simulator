import {timePoints,tick} from './arrange.js'
import {flightTime} from './profiles.js'
import {MAX_CUES,score} from './director.js'

// Detect local transients on the user's audio, retaining only a small
// envelope for the editor. Never put audio samples in a draft or a score.
export function analyzePulse(channels,rate){
  const step=Math.max(1,Math.round(rate/100)),count=Math.ceil(channels[0].length/step)
  const envelope=new Float32Array(count),attack=new Float32Array(count)
  let peak=0,previous=0
  for(let frame=0;frame<count;frame++){
    let power=0
    for(const ch of channels){
      const end=Math.min(ch.length,(frame+1)*step)
      for(let i=frame*step;i<end;i++)power+=ch[i]*ch[i]
    }
    const value=Math.sqrt(power/(step*channels.length))
    peak=Math.max(peak,value)
    envelope[frame]=value
    attack[frame]=Math.max(0,value-previous)
    previous=Math.max(value,previous*.86)
  }
  const beats=[]
  if(peak>.00001){
    let last=-100
    for(let i=0;i<count;i++){
      envelope[i]/=peak
      const v=attack[i]
      if(v<peak*.034||v<(attack[i-1]??0)||v<=(attack[i+1]??0))continue
      let sum=0
      const a=Math.max(0,i-30),b=Math.min(count,i+31)
      for(let j=a;j<b;j++)sum+=attack[j]
      if(v<sum*3.4/(b-a))continue
      if(i-last<23){
        if(v<=attack[last])continue
        beats.pop()
      }
      beats.push(Math.round(i*step*100/rate)/100);last=i
    }
  }
  return {beats,envelope,seconds:channels[0].length/rate,hz:rate/step}
}
export async function analyzeFile(file){
  const decoder=new OfflineAudioContext(1,1,12000)
  const buffer=await decoder.decodeAudioData(await file.arrayBuffer())
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i))
  return analyzePulse(channels,buffer.sampleRate)
}
export function snapGroup(cues,ids,beats){
  const points=timePoints(cues),selected=points.filter(p=>ids.has(p.index))
  const earliest=Math.min(...selected.map(p=>p.at))
  const start=Math.min(...selected.map(p=>p.burst))
  let closest=Infinity
  for(const beat of beats){
    const offset=tick(beat)-start
    if(offset>=-earliest&&Math.abs(offset)<Math.abs(closest))closest=offset
  }
  if(!Number.isFinite(closest))throw Error('选区附近没有可对齐的节拍')
  return closest/100
}
export function arrangeBeats(beats){
  const rows=[]
  let last=-300,previous=0
  const kinds=['waterburst','peony','ring','doublepeony','fan','silverrain','jellyrise','supernova','goldwillow']
  for(const beat of beats){
    const burst=tick(beat)
    const kind=kinds[rows.length%kinds.length],at=burst-tick(flightTime(kind))
    if(at<previous||burst-last<235)continue
    if(at-previous>1500||rows.length===MAX_CUES)break
    rows.push({kind,x:[.5,.29,.71,.5][rows.length%4],y:rows.length%3?.31:.24,gap:(at-previous)/100})
    previous=at;last=burst
  }
  if(!rows.length||score(rows).conflict>=0)throw Error('未找到合适的节拍，请试试鼓点更清晰的音频')
  return rows
}
