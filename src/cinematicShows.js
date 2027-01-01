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

// Distinct spatial motifs are grouped on the bloom clock: a visible ripple,
// an aerial answer, then a separate shore layer. The denser portions overlap
// natural tails, not an endless wall of simultaneous full-size blooms.
export const cinematicShows=[
 {id:'starlight',name:'星河低语',scene:'tekapo',description:'蓝银星环左右穿梭，双层牡丹与万星二重爆交相辉映，银色星雨和水岸凤尾推动星河终章。',cues:arrange((put,row)=>{
   row(.15,[.24,.50,.76],.43,['waterburst'],[blue,pearl,blue],.78,0,.42)
   row(4.0,[.17,.34,.50,.66,.83],.31,['ring','peony','saturn','peony','ring'],[blue,aqua,pearl,aqua,blue],.86,.07,.22)
   row(5.4,[.26,.74],.43,['fan'],[pearl,aqua],.8,0,.32)
   row(7.5,[.72,.53,.34,.15],.25,['bees','cross','mille','bees'],[lavender,pearl,moonBlue,aqua],.94,.06,.28)
   put(10.35,'doublepeony',.50,.19,lavender,1.15)
   row(10.6,[.26,.74],.37,['ring'],[aqua,blue],.73,0,.14)
   row(11.8,[.24,.50,.76],.43,['waterburst','fan','waterburst'],[blue,pearl,blue],.8,0,.26)
   // First large starfield: a high silver focal point above a travelling row.
   row(15.3,[.20,.36,.64,.80],.29,['saturn','cross','mille','saturn'],[blue,pearl,pearl,aqua],.95,.06,.12)
   put(16.1,'supernova',.50,.18,pearl,1.12)
   row(17.2,[.18,.37,.63,.82],.40,['fan','waterburst'],[lavender,aqua],.84,0,.26)
   row(19.8,[.74,.56,.38,.20],.32,['shifting','peony','ring','shifting'],[lavender,aqua,blue,lavender],.94,.03,.30)
   row(22.1,[.25,.50,.75],.22,['doublepeony','chrysanthemum','doublepeony'],[moonBlue,'#f5d8aa',moonBlue],1.02,.05,.25)
   row(23.4,[.29,.71],.43,['fan'],[blue,lavender],.81,0,.38)
   // A slower central beat lets the glittering shapes breathe without a blank sky.
   row(26.4,[.24,.50,.76],.28,['ring','silverrain','ring'],[aqua,pearl,aqua],1.01,.05,.27)
   row(29.1,[.18,.38,.62,.82],.34,['bees','cross','mille','bees'],[blue,mint,lavender,blue],.93,.04,.32)
   row(30.8,[.28,.72],.44,['waterburst'],[pearl,blue],.78,0,.38)
   row(33.3,[.30,.50,.70],.23,['doublepeony','supernova','doublepeony'],[lavender,pearl,lavender],1.08,.055,.19)
   row(34.6,[.17,.35,.65,.83],.38,['ring','peony','peony','ring'],[blue,mint,mint,blue],.73,.035,.23)
   row(36.7,[.21,.43,.57,.79],.43,['fan','waterburst','waterburst','fan'],[aqua,pearl,pearl,aqua],.82,0,.26)
   row(39.1,[.20,.39,.61,.80],.25,['silverrain','goldwillow','goldwillow','silverrain'],[moonBlue,warm,pearl,blue],.92,.06,.24)
   put(40,'shifting',.50,.18,lavender,1.04)
   row(42.3,[.19,.37,.63,.81],.37,['saturn','ring','ring','saturn'],[aqua,lavender,lavender,aqua],.72,.035,.19)
   row(43.2,[.27,.50,.73],.24,['willow','cascade','willow'],[moonBlue,lavender,moonBlue],.9,.035,.22)
   row(44.3,[.20,.40,.60,.80],.43,['fan','waterburst'],[blue,pearl],.85,0,.20)
   // Crescendo works in three different heights, with blooms before the dominant crown.
   row(46.0,[.16,.33,.50,.67,.84],.29,['cross','silverrain','doublepeony','silverrain','cross'],[blue,lavender,pearl,lavender,blue],.91,.055,.16)
   row(48.3,[.23,.40,.60,.77],.38,['ring','peony','peony','ring'],[aqua,mint,mint,aqua],.74,.025,.20)
   row(50.07,[.20,.36,.50,.64,.80],.26,['willow','goldwillow','willow','goldwillow','willow'],[blue,warm,pearl,warm,blue],1.0,.065,.0)
   row(50.07,[.22,.50,.78],.43,['fan','waterburst','fan'],[blue,pearl,blue],.85,0,.20)
   row(52.1,[.27,.73],.46,['fan'],[blue],.70,0,.30)
 })},
 {id:'aurora',name:'冰海极光',scene:'fuji',description:'银蓝、青绿与淡紫在雪山上方接力，星环、变色菊与双重爆层层铺开彩带，结尾化为银冠与水光。',cues:arrange((put,row)=>{
   row(.30,[.20,.40,.60,.80],.42,['waterburst','fan'],[blue,pearl,mint,blue],.83,0,.36)
   row(4.3,[.17,.34,.52,.69,.86],.33,['ring','peony','saturn','peony','ring'],[moonBlue,aqua,auroraLilac,aqua,moonBlue],.90,.05,.22)
   row(6.6,[.21,.50,.79],.42,['fan'],[mint,pearl,mint],.8,0,.35)
   row(8.2,[.80,.64,.48,.32,.16],.25,['bees','cross','doublepeony','mille','bees'],[lavender,moonBlue,pearl,moonBlue,lavender],.95,.055,.30)
   row(11.8,[.26,.50,.74],.38,['ring','shifting','ring'],[aqua,mint,aqua],.80,0,.22)
   row(13.1,[.22,.40,.60,.78],.43,['waterburst','fan'],[mint,aqua],.86,0,.26)
   row(15.8,[.21,.39,.61,.79],.24,['silverrain','goldwillow','goldwillow','silverrain'],[moonBlue,warm,pearl,moonBlue],1.02,.055,.18)
   put(17.1,'supernova',.50,.18,pearl,1.10)
   row(18.3,[.15,.35,.65,.85],.35,['saturn','peony','peony','saturn'],[auroraLilac,blue,blue,auroraLilac],.80,.04,.34)
   row(21.2,[.24,.50,.76],.43,['fan','waterburst','fan'],[mint,pearl,mint],.9,0,.30)
   row(23.9,[.20,.38,.62,.80],.26,['doublepeony','cross','mille','doublepeony'],[moonBlue,lavender,lavender,moonBlue],1.03,.04,.24)
   put(25,'saturn',.50,.19,aqua,1.12)
   row(27.0,[.18,.37,.63,.82],.36,['bees','ring','ring','bees'],[mint,blue,blue,mint],.88,.04,.28)
   row(28.8,[.22,.50,.78],.43,['fan'],[auroraLilac,pearl,auroraLilac],.79,0,.30)
   row(31.4,[.24,.50,.76],.22,['goldwillow','shifting','goldwillow'],[gold,auroraLilac,warm],1.03,.075,.20)
   row(34.2,[.20,.36,.64,.80],.36,['ring','peony','peony','ring'],[blue,mint,mint,blue],.85,.03,.24)
   row(36.0,[.16,.33,.50,.67,.84],.27,['cross','mille','silverrain','mille','cross'],[lavender,moonBlue,pearl,moonBlue,lavender],.96,.06,.15)
   row(38.1,[.20,.40,.60,.80],.44,['fan','waterburst'],[mint,aqua],.80,0,.27)
   // Midpoint: a light ribbon travels west to east; answering flashes come back across the lake.
   row(42.0,[.14,.30,.46,.62,.78,.86],.29,['ring','cross','saturn','doublepeony','mille','ring'],[moonBlue,lavender,mint,pearl,auroraLilac,blue],.95,.045,.38)
   row(44.3,[.84,.65,.50,.35,.16],.44,['fan','waterburst'],[mint,pearl,aqua,auroraLilac,blue],.87,0,.22)
   row(46.1,[.18,.36,.64,.82],.23,['shifting','silverrain','silverrain','shifting'],[auroraLilac,pearl,pearl,moonBlue],.99,.04,.22)
   put(47.2,'supernova',.50,.18,pearl,1.13)
   row(48.1,[.18,.36,.64,.82],.37,['ring','bees','bees','ring'],[blue,mint,mint,blue],.82,.03,.20)
   row(50.3,[.24,.50,.76],.43,['waterburst','fan','waterburst'],[aqua,pearl,aqua],.87,0,.24)
   row(53.2,[.22,.50,.78],.26,['cascade','silverrain','cascade'],[moonBlue,pearl,moonBlue],1.04,.06,.34)
   row(56.5,[.75,.50,.25],.35,['saturn','doublepeony','saturn'],[lavender,pearl,mint],.94,.045,.28)
   row(58.8,[.20,.40,.60,.80],.44,['fan','waterburst'],[moonBlue,aqua],.82,0,.28)
   row(61.0,[.18,.36,.64,.82],.28,['bees','mille','cross','bees'],[mint,pearl,lavender,mint],.96,.055,.22)
   put(63,'goldwillow',.50,.18,warm,1.14)
   row(65.3,[.17,.35,.65,.83],.34,['ring','doublepeony','doublepeony','ring'],[moonBlue,lavender,lavender,moonBlue],.89,.035,.20)
   row(67.2,[.24,.50,.76],.43,['waterburst','fan','waterburst'],[mint,pearl,mint],.91,0,.27)
   row(68.4,[.24,.5,.76],.22,['willow','brocade','willow'],[blue,pearl,blue],.92,.035,.23)
   row(69.0,[.20,.40,.60,.80],.27,['silverrain','cross','mille','silverrain'],[moonBlue,pearl,pearl,moonBlue],1.08,.05,.21)
   row(71.2,[.22,.50,.78],.37,['shifting','saturn','shifting'],[auroraLilac,aqua,auroraLilac],.90,.04,.26)
   row(72.5,[.19,.38,.62,.81],.22,['willow','silverrain','cascade','willow'],[moonBlue,aqua,pearl,blue],.94,.055,.24)
   row(73.4,[.18,.38,.62,.82],.44,['fan','waterburst'],[aqua,pearl],.86,0,.22)
   row(75.2,[.16,.29,.45,.63,.84],.28,['ring','doublepeony','supernova','doublepeony','ring'],[moonBlue,lavender,pearl,lavender,moonBlue],.94,.045,.18)
   row(76.2,[.25,.50,.75],.34,['shifting','peony','shifting'],[lavender,mint,moonBlue],.84,.02,.24)
   row(77.2,[.23,.40,.60,.77],.40,['cross','waterburst','waterburst','cross'],[mint,pearl,pearl,mint],.79,0,.22)
   row(79.57,[.15,.86],.32,['willow'],[moonBlue],1.0)
   row(79.85,[.31,.73],.25,['goldwillow'],[gold,warm],.97)
   put(80.07,'brocade',.54,.20,pearl,1.13)
   row(80.07,[.23,.5,.77],.43,['fan'],[auroraLilac,pearl,auroraLilac],.88,0,.20)
   row(82.15,[.26,.74],.46,['fan'],[aqua,moonBlue],.68,0,.25)
 })},
 {id:'mountain-song',name:'山海长歌',scene:'fuji',description:'暖金锦柳与玫红花冠在富士山右侧升起，月下冷银星阵蓄势回暖，末章万星、金冠和凤尾三层齐奏。',cues:arrange((put,row)=>{
   row(.20,[.43,.57,.71,.86],.43,['fan','waterburst'],[warm,gold,blush,warm],.84,0,.32)
   row(4.2,[.45,.58,.72,.87],.30,['doublepeony','chrysanthemum','shifting','peony'],[blush,gold,amber,warm],.96,.035,.24)
   row(6.5,[.48,.67,.85],.43,['waterburst','fan','waterburst'],[amber,warm,gold],.85,0,.26)
   row(8.0,[.45,.66,.87],.21,['goldwillow','saturn','goldwillow'],[gold,warm,amber],1.05,.055,.30)
   row(10.9,[.50,.62,.75,.89],.37,['bees','ring','ring','bees'],[blush,warm,warm,blush],.78,.035,.26)
   row(13.3,[.45,.57,.75,.87],.26,['mille','peony','cross','mille'],[warm,amber,blush,warm],1.02,.045,.19)
   row(15.2,[.44,.58,.72,.87],.43,['fan','waterburst'],[gold,warm],.82,0,.24)
   put(17.8,'supernova',.69,.18,gold,1.14)
   row(18.3,[.48,.61,.80,.89],.34,['ring','heart','heart','ring'],[amber,blush,blush,amber],.81,.025,.22)
   row(21.1,[.46,.65,.85],.24,['doublepeony','chrysanthemum','doublepeony'],[blush,warm,amber],1.06,.04,.24)
   row(23.2,[.43,.57,.72,.88],.45,['waterburst','fan'],[warm,gold],.85,0,.19)
   row(25.8,[.46,.58,.77,.88],.28,['goldwillow','cross','mille','goldwillow'],[gold,warm,warm,amber],1.03,.05,.24)
   row(28.3,[.48,.65,.84],.37,['shifting','peony','shifting'],[amber,blush,gold],.89,.02,.26)
   row(30.5,[.44,.58,.72,.87],.43,['fan','waterburst'],[warm,gold],.85,0,.27)
   row(33.0,[.47,.66,.86],.22,['silverrain','brocade','silverrain'],[warm,gold,pearl],1.12,.05,.15)
   row(34.3,[.49,.61,.76,.89],.36,['saturn','ring','ring','saturn'],[blush,amber,warm,blush],.78,.02,.23)
   row(36.7,[.44,.58,.72,.87],.43,['waterburst','fan'],[amber,warm],.87,0,.22)
   row(38.8,[.46,.60,.78,.88],.26,['bees','cross','mille','bees'],[blush,warm,warm,amber],.97,.03,.22)
   row(41.2,[.50,.67,.84],.36,['doublepeony','saturn','doublepeony'],[blush,pearl,gold],.94,.035,.25)
   row(43.8,[.44,.65,.85],.43,['fan'],[gold,warm,pearl],.84,0,.28)
   row(46,[.47,.66,.86],.21,['goldwillow','supernova','goldwillow'],[gold,warm,gold],1.10,.055,.18)
   row(47.3,[.47,.59,.77,.88],.36,['ring','peony','peony','ring'],[blush,amber,warm,blush],.81,.025,.25)
   row(49.1,[.44,.58,.72,.86],.43,['waterburst','fan'],[gold,warm],.84,0,.24)
   put(52.6,'brocade',.65,.21,gold,1.18)
   // Change atmosphere at the moonlit chapter. A softer entrance then accelerate again.
   row(56.4,[.46,.65,.84],.41,['fan','waterburst','fan'],[pearl,blue,pearl],.82,0,.34)
   row(59.1,[.48,.64,.83],.30,['ring','doublepeony','ring'],[moonBlue,pearl,lavender],.99,.06,.24)
   row(61.8,[.46,.58,.76,.89],.36,['bees','cross','mille','bees'],[aqua,pearl,pearl,moonBlue],.92,.035,.22)
   row(63.8,[.44,.58,.72,.86],.43,['waterburst','fan'],[moonBlue,pearl],.83,0,.22)
   row(66.3,[.47,.65,.85],.22,['silverrain','saturn','silverrain'],[moonBlue,pearl,lavender],1.02,.055,.28)
   row(68.8,[.49,.62,.76,.88],.37,['ring','peony','peony','ring'],[lavender,aqua,aqua,moonBlue],.84,.025,.19)
   row(70.9,[.44,.58,.72,.86],.43,['fan','waterburst'],[moonBlue,pearl],.84,0,.23)
   row(73.0,[.47,.66,.87],.21,['doublepeony','supernova','doublepeony'],[lavender,pearl,moonBlue],1.08,.052,.16)
   row(74.9,[.48,.61,.77,.89],.36,['cross','ring','ring','mille'],[moonBlue,lavender,lavender,pearl],.81,.02,.22)
   row(77.2,[.45,.65,.86],.43,['fan','waterburst','fan'],[aqua,pearl,moonBlue],.82,0,.27)
   row(79.5,[.48,.80],.36,['heart'],[lavender,blush],.98,0,.4)
   // Warm return: silver canopy transitions through coral and gold before the final rapid crescendo.
   row(83.2,[.46,.66,.86],.25,['goldwillow','silverrain','goldwillow'],[gold,pearl,warm],1.05,.04,.15)
   row(84.9,[.48,.61,.77,.89],.36,['shifting','peony','peony','shifting'],[amber,blush,blush,gold],.89,.02,.25)
   row(87.1,[.44,.58,.72,.86],.44,['waterburst','fan'],[pearl,warm],.87,0,.25)
   row(89.9,[.47,.65,.86],.23,['doublepeony','saturn','doublepeony'],[blush,warm,amber],1.08,.05,.26)
   row(92.5,[.48,.60,.76,.88],.36,['bees','cross','mille','bees'],[blush,warm,warm,amber],.98,.02,.24)
   row(94.5,[.44,.58,.72,.86],.43,['fan','waterburst'],[gold,warm],.84,0,.24)
   row(97.1,[.46,.67,.88],.22,['goldwillow','brocade','goldwillow'],[gold,warm,amber],1.11,.054,.22)
   row(99.1,[.49,.61,.77,.89],.34,['ring','peony','peony','ring'],[blush,warm,warm,amber],.85,.025,.21)
   row(100.2,[.46,.65,.87],.26,['willow','cascade','willow'],[gold,pearl,amber],.94,.035,.22)
   row(101.2,[.44,.58,.72,.86],.43,['waterburst','fan'],[amber,warm],.86,0,.25)
   row(103.2,[.46,.65,.87],.23,['silverrain','supernova','silverrain'],[pearl,warm,gold],1.09,.05,.20)
   row(104.1,[.49,.66,.84],.21,['willow','goldwillow','willow'],[warm,gold,amber],.97,.045,.20)
   row(105.1,[.47,.59,.77,.89],.35,['ring','doublepeony','doublepeony','ring'],[blush,gold,gold,blush],.86,.02,.20)
   row(106.0,[.48,.66,.86],.28,['mille','shifting','cross'],[blush,amber,warm],.94,.035,.21)
   row(106.5,[.41,.90],.46,['waterburst','fan'],[warm,amber],.72,0,.20)
   row(107.0,[.44,.58,.72,.86],.43,['fan','waterburst'],[gold,warm],.86,0,.20)
   row(108.5,[.48,.60,.75,.88],.39,['cross','peony','peony','cross'],[warm,blush,blush,warm],.84,.025,.14)
   put(110.07,'brocade',.68,.19,warm,1.18)
   row(110.07,[.49,.87],.29,['willow'],[warm],1.03)
   row(110.07,[.44,.58,.73,.87],.43,['fan','waterburst'],[gold,warm,gold,warm],.84,0,.18)
   row(112,[.51,.83],.46,['waterburst'],[gold,warm],.67)
   put(112.4,'fan',.67,.46,amber,.71)
 })}
]
