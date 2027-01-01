// Original visual choreography inspired by the public Victoria Harbour clip.
// No external music or video is included. Times are simulation launch seconds.
const gold='#ffbf58', pale='#ffe8bb', white='#f7f3ff', blue='#86a8ff', red='#ff3836', orange='#ff8c32', green='#72df32', mint='#c4ff8d', lilac='#ba9cf4'
const cues=[]
const lanes=[.14,.32,.5,.68,.86]
const altern=[.22,.4,.6,.78]
function group(t,kind,y,color,{xs=lanes,power=1,trail=1,pace=0,reverse=false,vary=0}={}){
 const chosen=reverse?[...xs].reverse():xs
 chosen.forEach((x,i)=>{
   const palette=Array.isArray(color)?color[i%color.length]:color
   cues.push({at:Math.round((t+pace*i)*100)/100,kind:Array.isArray(kind)?kind[i%kind.length]:kind,x,y:Math.round((y+(i%2===1?vary:0))*100)/100,power,trail,color:palette})
 })
}
// Each row is an original lane arrangement, not an exact event transcription.
group(.00,'chrysanthemum',.22,pale,{power:1.22,trail:1.15,pace:.10,vary:.03})
group(.86,'peony',.39,red,{xs:altern,power:.82,trail:.70,pace:.10,reverse:true})
group(2.85,'silverrain',.30,blue,{power:1.06,pace:.08,vary:.03})
group(4.75,'fan',.43,pale,{xs:[.22,.5,.78],power:.82,trail:1.18,pace:.15})
group(5.70,'chrysanthemum',.22,gold,{power:1.24,trail:1.2,pace:.08,reverse:true})
group(7.58,'silverrain',.32,white,{power:1.17,pace:.08})
group(9.67,'mille',.22,pale,{xs:altern,power:1.08,trail:.83,pace:.08,reverse:true})
group(11.66,'silverrain',.32,blue,{power:1.14,pace:.10})
group(13.67,'doublepeony',.28,lilac,{xs:[.21,.5,.79],power:1.1,pace:.16})
group(15.60,'silverrain',.37,blue,{power:1.02,pace:.12,reverse:true})
// First grand cross-harbour tableau: gold spokes above, blue points mid-sky,
// small red coronas and gold pinpoints under them. Different than exact film timing.
group(17.72,'chrysanthemum',.20,pale,{power:1.30,trail:1.35,pace:.07,vary:.04})
group(18.27,'peony',.42,red,{xs:altern,power:.76,trail:.65,pace:.12,reverse:true})
group(20.25,'silverrain',.30,blue,{power:1.22,pace:.08})
group(22.50,'peony',.40,[gold,red,gold,red,gold],{power:.82,pace:.08,reverse:true})
group(24.66,'chrysanthemum',.32,gold,{power:1.12,trail:1.22,pace:.07})
group(26.64,'doublepeony',.21,red,{xs:altern,power:1.18,pace:.10,reverse:true})
group(28.72,['goldcluster','mille','goldcluster','mille','goldcluster'],.26,gold,{power:1.12,trail:.86,pace:.08})
group(30.90,'peony',.30,red,{power:1.22,pace:.07,reverse:true})
group(33.13,'silverrain',.36,lilac,{power:1.04,pace:.09})
group(35.27,'doublepeony',.23,red,{xs:[.15,.38,.62,.85],power:1.20,pace:.12,reverse:true})
group(37.42,'peony',.34,[gold,pale,gold,pale,gold],{power:1,pace:.09})
group(39.56,'goldcluster',.22,gold,{xs:[.22,.5,.78],power:1.27,trail:.85,pace:.18})
// Contrasting cool constellation in the foreground and green upper field.
group(41.71,'peony',.28,mint,{power:1.10,pace:.08,reverse:true})
group(43.93,'silverrain',.37,blue,{power:1.18,pace:.07})
group(46.11,'doublepeony',.25,green,{power:1.12,pace:.10,reverse:true})
group(48.38,'peony',.38,mint,{xs:altern,power:.84,pace:.10})
group(50.58,'goldcluster',.20,gold,{power:1.28,trail:.80,pace:.10})
group(52.73,'silverrain',.34,blue,{power:1.14,pace:.07,reverse:true})
group(54.97,['goldcluster','supernova','goldcluster'],.20,pale,{xs:[.21,.50,.79],power:1.12,trail:1.02,pace:.20})
group(57.37,'silverrain',.37,blue,{power:1.13,pace:.08})
group(59.69,'peony',.23,red,{xs:altern,power:1.05,pace:.12,reverse:true})
group(61.93,'silverrain',.32,[blue,lilac,blue,lilac,blue],{power:1.15,pace:.08})
group(64.15,'chrysanthemum',.36,orange,{xs:altern,power:.9,trail:1.05,pace:.10,reverse:true})
group(66.42,'silverrain',.31,blue,{power:1.15,pace:.07})
group(68.62,['goldcluster','mille','goldcluster'],.23,gold,{xs:[.2,.5,.8],power:1.18,trail:.81,pace:.16})
group(70.90,'chrysanthemum',.22,gold,{power:1.24,trail:1.32,pace:.07,reverse:true})
group(71.98,'peony',.41,orange,{xs:altern,power:.82,pace:.10})
// Finale: warm-to-green fan across the skyline, then a golden-white last
// canopy, bright central blooms and small lower stars; naturally decays.
group(74.62,'doublepeony',.27,green,{power:1.21,pace:.07})
group(76.82,'silverrain',.36,mint,{power:1.13,pace:.08,reverse:true})
group(78.98,'chrysanthemum',.21,pale,{power:1.31,trail:1.27,pace:.07})
group(81.16,'peony',.38,[green,mint,green,mint,green],{power:1.05,pace:.09,reverse:true})
group(83.48,['mille','goldcluster','mille','goldcluster'],.25,gold,{xs:altern,power:1.22,trail:.8,pace:.08})
group(85.76,'doublepeony',.23,[pale,mint,pale,mint,pale],{power:1.2,pace:.06})
group(88.00,'peony',.39,blue,{xs:[.27,.5,.73],power:.74,pace:.12,reverse:true})
cues.sort((a,b)=>a.at-b.at)
let last=0
export const victoriaHarbour={id:'victoria-harbour',name:'维港星海',scene:'uyuni',description:'五列海天宽幅，金白大菊与蓝白星雨分层接力，红绿花冠交错，金色裂星簇照亮水面。',cues:cues.map(({at,...row})=>{let gap=Math.round((at-last)*100)/100;last=at;return {...row,gap}})}
