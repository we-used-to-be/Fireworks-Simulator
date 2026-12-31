import {flightTime} from './profiles.js'
import {cinematicShows} from './cinematicShows.js'

// Write each chord on the aerial launch clock. Delay shore effects so the
// whole chord opens together. A shoreline opening uses -flightTime().
const gold='#ff9426',rose='#ff285d',peach='#ff6c42'
const ice='#369dff',mint='#20e9b2',violet='#962eff',silver='#b5dfff'
function compose(arrange){
  const beats=[]
  function put(at,kind,x=.5,y=.28,color,power=1){
    at+=flightTime()-flightTime(kind)
    const cue={at,kind,x:+x.toFixed(3),y:+y.toFixed(3)}
    if(color)cue.color=color
    if(power!==1)cue.power=power
    beats.push(cue)
  }
  function pair(at,kind,x,y,color,delay=0,power=1){
    put(at,kind,x,y,color,power)
    put(at+delay,kind,1-x,y,color,power)
  }
  arrange(put,pair)
  let previous=0
  return beats.sort((a,b)=>a.at-b.at).map(({at,...row})=>{
    const tick=Math.round(at*100)
    const gap=(tick-previous)/100
    previous=tick
    return {...row,gap}
  })
}

// Each row is read from the left shore to the right. Pair the outer colours
// and leave extra headroom above the middle for crowns and silhouettes.
const flowers={
  P:'peony',G:'chrysanthemum',W:'willow',R:'ring',S:'saturn',H:'heart',
  C:'cascade',M:'mille',X:'cross',B:'bees',T:'shifting',K:'brocade',
  F:'fan',U:'waterburst'
}
const colours={g:gold,r:rose,p:peach,b:ice,m:mint,v:violet,s:silver}
function tableau(put){
  return (at,pattern,dyes,y,arch=0,power=1,stagger=0)=>{
    const n=pattern.length
    const halfWidth=(pattern==='PP'||pattern==='HH')?.134:n<=3?.285:n<=5?.355:.393
    for(let i=0;i<n;i++){
      const q=n===1?0:(2*i/(n-1)-1)
      const x=.5+q*halfWidth
      // In a travelling row the two shores answer each other in mirrored pairs.
      const delay=stagger>=0?Math.abs(q)*stagger:(Math.abs(q)-1)*stagger
      put(at+delay,flowers[pattern[i]],x,y+arch*q*q,colours[dyes[i%dyes.length]],power)
    }
  }
}

function letter(put){
  const row=tableau(put)
  row(-flightTime(),'FFFFF','g',.37,0,.86)
  row(0,'PPPPPPP','r',.205,.18,1.19)
  row(3.1,'HGHGH','rgrgr',.29,.02,1.08)
  row(7.1,'PPPPP','p',.39,-.15,1.18)
  row(10,'SSS','r',.24,.04,1.21)
  row(11,'UUUUU','g',.39,0,.96,-.65)
  row(14.2,'MMHMM','rrgrr',.23,.12,1.23)
  row(17.6,'GKG','g',.19,.085,1.21)
  row(20,'PPPP','r',.415,-.09,1.05)
  row(24,'HHH','r',.255,.035,1.19)
  row(24,'FFFFF','g',.39,0,.94)
  row(28.7,'WMW','grg',.225,.04,1.22)
  row(28.7,'UU','g',.39,0,.93)
  row(31,'RRRRR','p',.32,-.08,1.03)
  row(33,'PPPPPPP','rpr',.2,.2,1.16,.6)
  row(35.1,'FFF','g',.39,0,.95)
  row(38.6,'HHHHH','r',.27,.045,1.03)
  row(40.7,'UUUUUUU','g',.41,0,.87)
  row(43,'GGGG','g',.235,.095,1.04)
  row(47,'GHKHG','grgrg',.21,.095,1.19)
  row(47,'PP','p',.394,0,.95)
  row(47,'FUFUF','g',.4,0,.88)
}

function crossing(put){
  const row=tableau(put)
  row(-flightTime(),'UUUUU','b',.39,0,.92)
  row(0,'RRSRSRR','bbsmsbb',.21,.19,.91)
  row(3.3,'PPPPP','m',.39,-.14,1.19)
  row(8.6,'XGXGX','bsbsb',.25,.085,1.15)
  row(8.6,'FF','m',.4)
  row(12.1,'SSS','vbm',.3,.015,1.15)
  row(16,'UUU','m',.35)
  row(16,'PPPPP','b',.22,.16,1.18,-.75)
  row(20.8,'CCC','s',.235,.035,1.14)
  row(20.8,'FFFF','b',.38)
  row(24.2,'RMRMR','bmbmb',.32,-.075,1.09)
  row(27.8,'HHH','v',.26,.04,1.24)
  row(30.9,'PPSPSPP','bbvbvbb',.21,.16,1.1)
  row(33.9,'GGGGG','s',.32,-.07,1.06)
  row(37.2,'FFFFF','b',.4)
  row(39.5,'XXXXX','m',.26,.07,1.19,.54)
  row(43.6,'SSS','b',.24,.12,1.13)
  row(43.6,'UUUU','m',.39)
  row(48.5,'PPPPP','v',.32,.015,1.25)
  row(52.7,'BMBMB','mbmbm',.24,.14,1.2)
  row(52.7,'FF','s',.4)
  row(56,'RRRRR','b',.4,-.17,1.02,-.82)
  row(59.1,'PPP','b',.24,.05,1.22)
  row(62.4,'KKK','s',.22,.055,1.13)
  row(62.4,'FFFF','m',.4)
  row(65.8,'PPPPP','b',.39,-.1,1.16)
  row(69.4,'MMMMM','m',.215,.085,1.25)
  row(73.5,'HHH','v',.27,.035,1.06)
  row(73.5,'UUUUU','s',.38,0,.89)
  row(77,'SSS','b',.32,-.05,1.1)
  row(80,'PPPP','m',.4,-.07,1.14)
  row(82.6,'GGGGG','b',.2,.16,1.19)
  row(82.6,'FF','s',.39)
  row(86,'RRRRR','m',.39,-.14,1.04)
  row(89,'FFFFF','b',.39,0,.92)
  row(92.2,'XTXTX','vsvsv',.22,.165,1.14)
  row(95.6,'PPPPPPP','b',.35,-.13,1.14,.6)
  row(99,'GGGGG','s',.23,.09,1.11)
  row(102,'SSS','m',.25,.04,1.19)
  row(102,'UU','b',.4)
  row(106,'PPPPPPP','s',.225,.14,1.11)
  row(110.7,'CWC','b',.22,.06,1.27)
  row(113.3,'XXXXX','m',.3,.03,1.12)
  row(113.3,'FFFF','s',.39)
  row(118.7,'PPP','v',.27,.085,1.25)
  row(123,'SSS','b',.26,.035,1.18)
  row(123,'FUFUF','m',.41,0,.84)
  row(126,'RRRR','s',.38,-.11,1.05)
  row(129.2,'PPPPP','v',.23,.11,1.15)
  row(132.1,'MMMMM','b',.23,.1,1.23)
  row(134,'PPPPPPP','m',.4,-.13,1.11,-.78)
  row(138,'RRRRR','b',.24,.1,1.11)
  row(142,'GKG','s',.19,.08,1.28)
  row(142,'FFFFF','b',.39,0,.92)
  row(145,'XXXX','m',.375,-.045,1.09)
  row(149,'HHHHH','m',.26,.06,1.04)
  row(153.2,'SRSRS','bmbmb',.22,.125,1.05)
  row(155,'PPPPPPP','v',.4,-.1,1.1)
  row(158.8,'GGG','b',.22,.12,1.14)
  row(162,'UUUUU','m',.38,0,.97,-.7)
  row(167,'SWSWS','bsbsb',.205,.083,1.16)
  row(167,'RRRR','m',.414,0,.94)
  row(167,'FFF','s',.41,0,.88)
}

function mirror(put){
  const row=tableau(put)
  row(-flightTime(),'UUUUU','g',.37,0,.98)
  // Three variations on the same shoreline. Each returns in a new colour,
  // with a different silhouette, cadence and direction of movement.
  for(let i=0;i<3;i++){
    const t=i*94
    const high=['g','b','r'][i],low=['r','m','g'][i],accent=['b','v','s'][i]
    const crown=['GMKMG','XWSWX','GWHWG'][i]
    row(t,['PPHHHPP','RRSRSRR','XXGGGXX'][i],high,.23,.13,i===2?1.13:.94)
    row(t+3.3,'PPPPP',low,.4,-.17,1.16)
    row(t+6.5,['FFFFF','UUUUU','FFFFF'][i],high,.39,0,.92)
    row(t+9.6,crown,high+accent+high+accent+high,.2,.105,1.17)
    row(t+9.6,'FF',low,.38)
    row(t+13,'RRRRR',accent,.4,-.12,1.04,.64)
    row(t+16.8,['XXXXX','PPPPP','HHHHH'][i],low,.25,.1,1.13)
    row(t+20.8,['SSS','HHH','MMM'][i],accent,.24,.07,1.22)
    row(t+20.8,'UUUUU',high,.39,0,.91)
    row(t+24.4,'PPPP',low,.33,-.08,1.23)
    row(t+27.1,['RMR','GSG','XKX'][i],accent,.21,.04,1.24)
    row(t+30,'GGGGG',high,.215,.15,1.18)
    row(t+30,'FF',low,.36)
    row(t+32.8,['XTXTX','BMBMB','STSTS'][i],accent,.37,-.125,1.12)
    row(t+36.1,['HHH','SSS','GGG'][i],high,.225,.05,1.18)
    row(t+39.6,'UUUUUUU',low,.4,0,.82,i===1?1:-1)
    row(t+42.6,['CCC','WWW','KKK'][i],high,.22,.035,1.21)
    row(t+45,'PPPPP',accent,.39,-.09,1.15)
    row(t+49,'RRRR',high,.23,.1,1.05)
    row(t+53.9,['HHH','SSS','HHH'][i],low,.26,.035,1.13)
    row(t+53.9,'FFFFF',high,.395,0,.9)
    row(t+57,'XXXX',accent,.36,-.13,1.22)
    row(t+60.1,['SSS','MMM','TTT'][i],high,.22,.045,1.17)
    row(t+63.3,'PPPPPPP',low,.22,.175,1.15)
    row(t+66.3,['MMMMM','GGGGG','TTTTT'][i],high,.34,-.11,1.1)
    row(t+70.4,'UUUUUUU',accent,.4,0,.92)
    row(t+73.2,['HHH','PPP','RRR'][i],low,.24,.03,1.19)
    row(t+76,['SSS','HHH','WWW'][i],high,.215,.045,1.26)
    row(t+78,'RPRPR',low,.4,-.15,1.11)
    row(t+81.6,'FF',accent,.39)
    row(t+84.2,['MMM','GGG','XXX'][i],accent,.21,.045,1.23)
    row(t+87.2,'PPPPP',high,.28,.035,1.2)
    row(t+89.5,'UUUUU',low,.36,0,.95)
  }
  row(282,'WWWWW','g',.245,.06,1.2)
  row(287,'GMKMG','grgrg',.205,.105,1.18)
  row(287,'HH','r',.4,0,.91)
  row(287,'UFUFU','g',.385,0,.93)
}

export const blossoms={
  name:'七色湖光 · 新花型',
  description:'水面独放，凤尾开扇，千轮与交叉星接力，锦冠收束。',
  cues:compose((put,pair)=>{
    put(-flightTime(),'waterburst',.5,.29,ice)
    pair(4,'fan',.25,.4,mint,.75)
    put(5.5,'mille',.5,.24,silver,1.16)
    pair(10,'bees',.27,.35,violet,1)
    put(12,'cross',.5,.25,mint,1.12)
    put(18,'shifting',.5,.3,rose,1.15)
    put(23,'brocade',.5,.22,gold,1.18)
    pair(23,'mille',.25,.27,rose)
    pair(23,'waterburst',.32,.41,gold,0,.82)
  })
}

function newYear(put){
  const row=tableau(put)
  // Invitation, farewell, a quiet turn of the year, celebration and finale.
  row(-flightTime(),'FFFFF','g',.37,0,.92)
  row(0,'GGPGG','gsgsg',.22,.15,1.12,.4)
  row(4.1,'RRR','s',.28,.075,1.05)
  row(7,'UUUUU','g',.39,0,.92)
  const digits=(at,year,color)=>{
    for(let i=0;i<year.length;i++)put(at,'digit'+year[i],.23+i*.18,.27,color,1)
  }
  digits(14,'2026','#ffbe62')
  // The two year tableaux are deliberately isolated from other blooms.
  row(22.3,'FFF','s',.39,0,.85)
  digits(29,'2027','#d8edff')
  row(38,'PPPPP','smsms',.26,.12,1.08,.36)
  row(41,'HHH','r',.27,.045,1.08)
  row(44.5,'RRRRR','bvs',.35,-.095,.96)
  row(47,'GMKMG','gsgsg',.205,.1,1.2)
  row(47,'UFUFU','g',.4,0,.9)
}

export const festivals=[
  {id:'letter',name:'晚风来信',scene:'reed-bank',description:'满岸金扇托起七枚红牡丹，爱心与金菊交替，十二枚锦冠花阵收尾。',cues:compose(letter)},
  {id:'crossing',name:'星河渡口',scene:'tekapo',description:'土星穿过蓝绿星环，三层花阵从两岸向中心汇聚，银柳与水面银扇齐放。',cues:compose(crossing)},
  {id:'mirror',name:'天空之镜',scene:'uyuni',description:'金红、蓝绿、玫金三幕映入镜面，双翼合拢再铺开，十二枚水天同放。',cues:compose(mirror)},
  {id:'new-year',name:'岁序新章',scene:'uyuni',description:'暖金告别2026，银白迎接2027；两幕数字倒映水面，星冠金瀑点亮新年。',cues:compose(newYear)},
  ...cinematicShows
]
