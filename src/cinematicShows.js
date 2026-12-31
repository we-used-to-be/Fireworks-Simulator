import {flightTime} from './profiles.js'

// A score is written on the visible-bloom clock rather than the trigger clock.
// The generated cues use the existing public v1 format, including shore effects.
function arrange(perform){
  const beats=[]
  const put=(time,kind,x,y,color,power=1)=>{
    const cue={kind,x:+x.toFixed(3),y:+y.toFixed(3),color}
    if(power!==1)cue.power=power
    beats.push({tick:Math.round((time-flightTime(kind))*100),cue})
  }
  function row(time,xs,y,kinds,colors,power=1,arch=0,step=0){
    const spread=Math.max(...xs.map(x=>Math.abs(x-.5)),.01)
    xs.forEach((x,i)=>put(time+i*step,kinds[i%kinds.length],x,y+arch*((x-.5)/spread)**2,colors[i%colors.length],power))
  }
  perform(put,row)
  let previous=0
  return beats.sort((a,b)=>a.tick-b.tick).map(({tick,cue})=>{
    const gap=(tick-previous)/100
    previous=tick
    return {...cue,gap}
  })
}

const pearl='#cce9ff',blue='#548dff',aqua='#56d6e8',lavender='#b99dff',mint='#75e9bd'
const gold='#ffb64f',amber='#ff8c57',blush='#ffacb4',warm='#ffe1b0'
const auroraLilac='#a477fa',moonBlue='#78b7ff'

export const cinematicShows=[
 {id:'starlight',name:'星河低语',scene:'tekapo',description:'特卡波湖银河下的蓝银星点与双层牡丹、闪烁星雨彼此回应，最后化为一线银色长尾。',cues:arrange((put,row)=>{
   put(.15,'waterburst',.50,.4,blue,.75)
   put(4.4,'ring',.27,.31,blue,.9)
   put(5.15,'fan',.28,.41,pearl,.74)
   put(7.5,'ring',.73,.31,blue,.9)
   put(8.25,'fan',.72,.41,pearl,.74)
   put(11,'saturn',.50,.25,pearl,1.12)
   row(16,[.29,.71],.37,['peony'],[aqua],.90)
   row(20.5,[.19,.81],.42,['fan'],[blue],.85)
   row(22.5,[.30,.50,.70],.27,['ring','saturn','ring'],[lavender,pearl,lavender],1.0,.04)
   put(28,'doublepeony',.50,.23,lavender,1.13)
   row(28.65,[.33,.67],.35,['ring'],[blue],.77)
   put(34.5,'cross',.27,.32,pearl,.94)
   put(36.5,'cross',.73,.32,pearl,.94)
   put(39.7,'silverrain',.34,.27,pearl,1.08)
   put(40.8,'silverrain',.66,.27,pearl,1.08)
   row(46,[.24,.76],.40,['fan'],[aqua],.85)
   row(50.07,[.20,.36,.50,.64,.80],.27,['willow','ring','willow','ring','willow'],[blue,lavender,pearl,lavender,blue],.98,.055)
   row(50.07,[.31,.69],.41,['fan'],[blue],.77)
   // A low blue answer remains under the falling silver willows, before the quiet loop seam.
   row(52.1,[.27,.73],.43,['fan'],[blue],.66,0,.3)
 })},
 {id:'aurora',name:'冰海极光',scene:'fuji',description:'富士山雪峰映着银蓝星雨，金色细尾交织成极光般的花阵，最后以长尾银冠落向湖面。',cues:arrange((put,row)=>{
   row(.30,[.26,.50,.74],.41,['waterburst'],[blue,pearl,blue],.85)
   put(5.1,'ring',.34,.36,blue,.92)
   put(8.2,'ring',.66,.36,blue,.92)
   row(12.5,[.25,.77],.29,['cross'],[moonBlue,auroraLilac],.98,.025,.58)
   put(18,'silverrain',.55,.22,pearl,1.1)
   row(18,[.23,.80],.31,['goldwillow'],[gold,warm],.9)
   row(22.2,[.19,.5,.81],.40,['fan'],[mint,pearl,mint],.9)
   put(25.5,'saturn',.56,.22,auroraLilac,1.08)
   row(25.5,[.23,.80],.32,['peony'],[moonBlue,lavender],.83)
   put(31.6,'doublepeony',.55,.21,lavender,1.12)
   row(36.8,[.21,.79],.30,['mille'],[auroraLilac],.95,0,.3)
   row(42,[.27,.73],.27,['ring'],[pearl],1.08)
   row(45.7,[.18,.5,.82],.42,['waterburst'],[pearl,aqua,pearl],.85)
   // Blue and lilac light travel across the actual green aurora; the luminous dome is the visual focal point.
   put(48.38,'ring',.15,.35,moonBlue,.88)
   put(48.69,'cross',.30,.27,lavender,.9)
   put(49,'silverrain',.53,.20,pearl,1.14)
   put(49.31,'cross',.72,.27,auroraLilac,.9)
   put(49.62,'ring',.86,.35,moonBlue,.88)
   row(49.0,[.75,.50,.25],.41,['fan'],[auroraLilac,aqua,pearl],.85,0,.29)
   put(55.6,'silverrain',.55,.22,pearl,1.2)
   row(61.2,[.22,.78],.36,['ring'],[blue],.98)
   put(65.4,'goldwillow',.56,.22,gold,1.14)
   row(65.4,[.24,.81],.32,['saturn'],[moonBlue],.95)
   row(70.2,[.18,.39,.61,.82],.40,['fan'],[mint,aqua],.82)
   row(74,[.25,.77],.27,['doublepeony'],[lavender,moonBlue],1.08)
   row(77.4,[.17,.32,.69,.84],.35,['ring'],[moonBlue,lavender,lavender,moonBlue],.82,.035)
   row(79.57,[.15,.86],.32,['willow'],[moonBlue],1.01)
   row(79.85,[.31,.73],.25,['goldwillow'],[gold,warm],.97)
   put(80.07,'brocade',.54,.20,pearl,1.15)
   row(80.07,[.27,.5,.73],.41,['fan'],[auroraLilac,pearl,auroraLilac],.89)
   row(82.15,[.26,.74],.46,['fan'],[aqua,moonBlue],.68,0,.25)
 })},
 {id:'mountain-song',name:'山海长歌',scene:'fuji',description:'富士山右侧锦柳应答，冷银双层牡丹开启第二幕，最终三层金冠、银柳与水光齐放。',cues:arrange((put,row)=>{
   row(.20,[.43,.65,.84],.42,['fan'],[warm,gold,warm],.84)
   put(5,'chrysanthemum',.63,.24,gold,1.11)
   put(8.5,'peony',.82,.35,blush,1.00)
   row(13.3,[.46,.68,.84],.36,['ring','peony','ring'],[gold,blush,gold],.98)
   row(19,[.49,.78],.24,['mille'],[warm],1.04)
   row(23,[.40,.60,.80],.41,['waterburst'],[gold],.92)
   put(27,'saturn',.65,.22,warm,1.17)
   row(27.5,[.42,.55,.79,.90],.39,['fan'],[gold,warm],.81)
   row(32,[.47,.82],.35,['peony'],[amber],1.08)
   row(36.8,[.45,.65,.84],.26,['cross','chrysanthemum','cross'],[warm,gold,warm],1.11,.09)
   row(42,[.47,.77],.42,['fan'],[amber,gold],.91)
   put(46,'goldwillow',.68,.20,gold,1.16)
   row(46,[.54,.82],.30,['peony'],[blush],.76)
   row(46,[.47,.89],.40,['ring'],[amber],.72)
   row(46.6,[.47,.68,.85],.42,['waterburst'],[gold,warm,gold],.87)
   put(52.6,'brocade',.65,.21,gold,1.18)
   row(61,[.48,.81],.33,['ring'],[pearl],.92)
   row(65,[.47,.65,.82],.30,['peony','saturn','peony'],[lavender,pearl,lavender],1.02,.055)
   row(69.7,[.40,.57,.75,.88],.41,['waterburst'],[moonBlue,pearl],.9,0,.25)
   put(74,'doublepeony',.67,.19,moonBlue,1.17)
   row(73.75,[.54,.80],.28,['cross'],[moonBlue,lavender],.83,0,.5)
   row(74.05,[.47,.90],.37,['ring'],[aqua,moonBlue],.72,0,.35)
   row(73.7,[.46,.67,.85],.42,['fan'],[moonBlue,pearl,lavender],.83,0,.28)
   row(79.5,[.48,.80],.36,['heart'],[lavender],.98,0,.4)
   row(83.2,[.46,.66,.84],.28,['goldwillow','silverrain','goldwillow'],[gold,pearl,warm],1.04,.04)
   row(88,[.44,.62,.81],.41,['fan'],[pearl,warm,gold],.90,0,.4)
   row(93,[.50,.76],.27,['shifting'],[amber,blush],1.12)
   put(98,'brocade',.67,.19,warm,1.17)
   row(98,[.54,.80],.28,['chrysanthemum'],[gold],.81)
   row(98,[.47,.89],.4,['ring'],[blush],.78)
   row(104,[.46,.68,.85],.37,['peony'],[blush,warm,blush],1.02)
   row(106,[.43,.58,.73,.87],.41,['waterburst'],[amber,warm,amber,warm],.82)
   row(108.5,[.47,.60,.75,.88],.4,['ring'],[blush,amber,amber,blush],.78,.02)
   put(110.07,'brocade',.68,.19,warm,1.18)
   row(110.07,[.49,.87],.29,['willow'],[warm],1.03)
   row(110.07,[.58,.78],.37,['cross'],[gold],.83)
   row(110.07,[.44,.58,.73,.87],.42,['fan'],[gold,warm,gold,warm],.84)
   // The closing shoreline motif echoes the opening, without cutting off the crown's long decay.
   row(112,[.51,.83],.46,['waterburst'],[gold,warm],.67)
   put(112.4,'fan',.67,.46,amber,.71)
 })}
]
