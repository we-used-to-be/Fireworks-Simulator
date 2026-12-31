import {flightTime} from './profiles.js'
import {random,SHOW} from './show.js'

// Leave breathing space between phrases. Keep the quiet programme sparse.
export function automatic(tempo='calm',seed=SHOW.seed){
  const rows=[],rng=random(seed)
  function put(at,x,y,kind){
    rows.push({at,x,y,kind,phase:rows.length*2.39996})
  }
  put(3.95,.34,.31,'peony')
  if(tempo==='calm'){
    put(11,.66,.31,'peony')
    put(13,.5,.24,'ring')
  }
  put(22,.66,.29,'chrysanthemum')
  put(23.4,.32,.39,'heart')
  if(tempo==='calm'){
    put(33.5,.5,.26,'jellyrise')
    put(37.8,.5,.30,'supernova')
  }
  if(tempo!=='quiet')put(48,.29,.3,'ring')
  put(52,.62,.25,'willow')
  if(tempo!=='quiet'){
    put(63,.22,.37,'peony')
    put(64.6,.72,.31,'ring')
    put(66.4,.48,.25,'chrysanthemum')
  }
  if(tempo==='calm'){
    // Each minute has a solo, an exchange and a miniature finale. Alternate
    // shore-level and high bursts. A shorter last phrase closes the loop.
    const phrases=[
      ['waterburst','fan','mille','peony'],
      ['ring','saturn','cross','bees'],
      ['cascade','peony','willow','waterburst'],
      ['shifting','ring','brocade','fan']
    ]
    for(let i=0;i<8;i++){
      const start=90+60*i
      const [solo,answer,crown,edge]=phrases[i%phrases.length]
      const x=.23+rng()*.07
      const lead=i%2?1-x:x
      put(start,.5,solo==='cascade'?.25:.31,solo)
      put(start+13,lead,.36,answer)
      put(start+13+(i<4?2:1),1-lead,.36,answer)
      const chord=start+29
      put(chord,.5,.24,crown)
      if(i>=4)put(chord,.5,.43,'heart')
      const side=chord+flightTime()-flightTime(edge)
      put(side,x,.37,edge)
      put(side,1-x,.37,edge)
      if(i>=4){
        put(chord+flightTime(),.14,.42,'fan')
        put(chord+flightTime(),.86,.42,'fan')
      }
      if(i===3||i===7)put(start+46,.5,.27,'shifting')
    }
    put(575,.5,.22,'brocade')
    put(575,.25,.36,'chrysanthemum')
    put(575,.75,.36,'chrysanthemum')
    put(575,.38,.42,'ring')
    put(575,.62,.42,'ring')
    put(575+flightTime(),.5,.43,'waterburst')
    put(575+flightTime(),.15,.4,'fan')
    put(575+flightTime(),.85,.4,'fan')
    return {period:600,rows}
  }
  const palette=['willow','peony','cascade','ring','saturn','chrysanthemum','mille','waterburst','fan','bees','shifting','cross','brocade']
  for(let bar=90;bar<600;bar+=60){
    const times=[3,25,42]
    const shift=Math.floor(rng()*palette.length)
    times.forEach((offset,i)=>{
      const side=i%2===0
      const kind=palette[(i+shift)%palette.length]
      const x=(side?.17:.61)+rng()*.22
      put(bar+offset+rng()*.8,x,kind==='cascade'?.22:.24+rng()*.13,kind)
    })
  }
  return {period:600,rows:rows.filter(r=>r.at<588)}
}
