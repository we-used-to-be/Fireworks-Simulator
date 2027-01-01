import {flightTime} from './profiles.js'
import {cinematicShows} from './cinematicShows.js'
import {victoriaHarbour} from './victoriaShow.js'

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
  F:'fan',U:'waterburst',D:'doublepeony',L:'goldwillow',N:'silverrain',V:'supernova'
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

function pairAccent(put,at,kind,x,y,color,power,delay=0){
  put(at,kind,x,y,color,power)
  put(at+delay,kind,1-x,y,color,power)
}

function letter(put){
  const row=tableau(put)
  // Gold fan invitation; pink double-layer flowers arrive in two replies.
  row(-flightTime(),'FFFFF','g',.37,0,.86)
  row(0,'PDPDPDP','rpr',.205,.18,1.13,.24)
  row(1.1,'UUU','pgp',.43,0,.80,-.28)
  row(3.1,'HGHGH','rgrgr',.29,.02,1.08)
  row(4.55,'BSB','rpr',.38,-.08,.83,-.44)
  row(6.4,'DDPDD','p',.39,-.15,1.08)
  row(7.7,'FUFUF','g',.43,0,.84,.32)
  row(9.5,'SSS','r',.24,.04,1.13)
  row(11,'UUUUU','g',.39,0,.96,-.65)
  row(12.2,'XNX','rsr',.25,.05,.84,.16)
  row(14.2,'MMHMM','rrgrr',.23,.12,1.11)
  row(15.8,'RBR','p',.4,-.03,.80,.28)
  row(17.3,'LVL','gpg',.19,.10,1.12)
  row(19.4,'PPPP','r',.415,-.09,1.05)
  row(20.5,'UFU','gpg',.43,0,.76)
  row(22.8,'HTH','rpr',.27,.04,1.07,.20)
  row(24,'FFFFF','g',.39,0,.94)
  row(25.8,'DND','rsr',.24,.04,1.06)
  row(28.1,'WMW','grg',.225,.04,1.13)
  row(28.7,'UU','g',.39,0,.93)
  row(30,'RRRRR','p',.32,-.08,1.03,.18)
  row(32.2,'DBPBPDD','rpr',.2,.2,1.01,.55)
  row(33.6,'UFU','g',.44,0,.79)
  row(35.1,'FFF','g',.39,0,.95)
  row(36.8,'TXT','p',.25,.03,1.06,.25)
  row(38.6,'HHHHH','r',.27,.045,1.03)
  row(39.75,'UNU','gsg',.405,0,.77,.12)
  row(40.7,'UUUUUUU','g',.41,0,.87,.34)
  row(42.2,'LNL','gsg',.21,.065,1.06,.18)
  row(43.4,'VDV','rgr',.315,.04,.95,.12)
  row(44.2,'FUF','g',.43,0,.82,.22)
  row(45.25,'RRR','p',.365,-.07,.81)
  row(47,'GHKHG','grgrg',.21,.095,1.19)
  row(47,'PP','p',.394,0,.95)
  row(47,'FUFUF','g',.4,0,.88)
}

function crossing(put){
  const row=tableau(put)
  row(-flightTime(),'UUUUU','b',.39,0,.92)
  row(0,'RRSRSRR','bbsmsbb',.21,.19,.91)
  row(3.3,'PDPDP','m',.39,-.14,1.19)
  row(8.6,'XNXNX','bsbsb',.25,.085,1.15)
  row(8.6,'FF','m',.4)
  row(12.1,'SSS','vbm',.3,.015,1.15)
  row(16,'UUU','m',.35)
  row(16,'DPVPD','b',.22,.16,1.18,-.75)
  row(20.8,'CNC','s',.235,.035,1.14)
  row(20.8,'FFFF','b',.38)
  row(24.2,'RMRMR','bmbmb',.32,-.075,1.09)
  row(27.8,'HHH','v',.26,.04,1.24)
  row(30.9,'DPSPSPD','bbvbvbb',.21,.16,1.1)
  row(33.9,'GLNLG','s',.32,-.07,1.06)
  row(37.2,'FFFFF','b',.4)
  row(39.5,'XXXXX','m',.26,.07,1.19,.54)
  row(43.6,'SSS','b',.24,.12,1.13)
  row(43.6,'UUUU','m',.39)
  row(48.5,'DPVPD','v',.32,.015,1.25)
  row(52.7,'BMBMB','mbmbm',.24,.14,1.2)
  row(52.7,'FF','s',.4)
  row(56,'RRRRR','b',.4,-.17,1.02,-.82)
  row(59.1,'DND','b',.24,.05,1.22)
  row(62.4,'LKL','s',.22,.055,1.13)
  row(62.4,'FFFF','m',.4)
  row(65.8,'PDBDP','b',.39,-.1,1.16)
  row(69.4,'MMMMM','m',.215,.085,1.25)
  row(73.5,'HHH','v',.27,.035,1.06)
  row(73.5,'UUUUU','s',.38,0,.89)
  row(77,'SVS','b',.32,-.05,1.1)
  row(80,'PPPP','m',.4,-.07,1.14)
  row(82.6,'GNGNG','b',.2,.16,1.19)
  row(82.6,'FF','s',.39)
  row(86,'RRRRR','m',.39,-.14,1.04)
  row(89,'FFFFF','b',.39,0,.92)
  row(92.2,'XTXTX','vsvsv',.22,.165,1.14)
  row(95.6,'DPBVBPD','b',.35,-.13,1.14,.6)
  row(99,'GLNLG','s',.23,.09,1.11)
  row(102,'SSS','m',.25,.04,1.19)
  row(102,'UU','b',.4)
  row(106,'DPRNRPD','s',.225,.14,1.11)
  row(110.7,'CWC','b',.22,.06,1.27)
  row(113.3,'XXXXX','m',.3,.03,1.12)
  row(113.3,'FFFF','s',.39)
  row(118.7,'DVD','v',.27,.085,1.25)
  row(123,'SSS','b',.26,.035,1.18)
  row(123,'FUFUF','m',.41,0,.84)
  row(126,'RRRR','s',.38,-.11,1.05)
  row(129.2,'DPNPD','v',.23,.11,1.15)
  row(132.1,'MMMMM','b',.23,.1,1.23)
  row(134,'DPBTBPD','m',.4,-.13,1.11,-.78)
  row(138,'RRRRR','b',.24,.1,1.11)
  row(142,'LKL','s',.19,.08,1.28)
  row(142,'FFFFF','b',.39,0,.92)
  row(145,'XXXX','m',.375,-.045,1.09)
  row(149,'HHHHH','m',.26,.06,1.04)
  row(153.2,'SRSRS','bmbmb',.22,.125,1.05)
  row(155,'PPPPPPP','v',.4,-.1,1.1)
  row(158.8,'NVN','b',.22,.12,1.14)
  row(162,'UUUUU','m',.38,0,.97,-.7)
  // Low-altitude counterpoint and small traveling aerial replies; the
  // long sequence gets a distinct answer between existing large tableaux.
  for(const [t,pattern,dyes,y,arch,power,stagger] of [
    [1.45,'UFU','bmb',.42,0,.76,.20],
    [5.8,'BRB','sbs',.37,-.1,.86,-.48],
    [10.3,'UFU','msm',.43,0,.77,.22],
    [14.1,'FUF','vbs',.42,0,.79,-.18],
    [18.5,'FUF','bmb',.415,0,.78,.26],
    [22.45,'RBR','svs',.37,-.07,.82],
    [26.1,'FUF','bmb',.43,0,.80,-.32],
    [29.15,'XNX','sbs',.35,-.055,.84,.24],
    [35.5,'UFU','msm',.43,0,.81,.25],
    [41.1,'RDR','bvb',.32,.035,.86],
    [46,'UFU','sbs',.43,0,.80,-.18],
    [50.5,'FUF','bmb',.43,0,.79,.2],
    [54.4,'RDR','vsv',.36,-.1,.85,.28],
    [57.7,'UFU','sms',.42,0,.8],
    [60.8,'FUF','bmb',.43,0,.76,-.25],
    [64.1,'BRB','bmb',.37,-.09,.86,.2],
    [67.65,'UFU','bmb',.42,0,.8,.25],
    [71.1,'FUF','svs',.43,0,.79,-.18],
    [75.1,'BRB','sbs',.4,-.08,.82,.22],
    [78.45,'UFU','sms',.42,0,.80,.14],
    [84.2,'FUF','mbm',.43,0,.79,.30],
    [87.4,'BRB','bmb',.36,.05,.86],
    [90.5,'UFU','vsv',.43,0,.8,-.20],
    [93.9,'FUF','bmb',.43,0,.8,.22],
    [97.5,'RBR','sbs',.4,-.06,.83,.2],
    [100.5,'UFU','bmb',.43,0,.79,.18],
    [104,'FUF','sms',.43,0,.81,.22],
    [108.4,'BRB','vsv',.37,-.055,.84,.18],
    [112.1,'UFU','bmb',.43,0,.76,.20],
    [115.4,'FUF','vsv',.43,0,.82,.26],
    [120.4,'BRB','bvb',.39,-.08,.82,.22],
    [124.7,'UFU','sbs',.43,0,.80,.22],
    [127.6,'FUF','bmb',.43,0,.82,.18],
    [130.8,'BRB','vsv',.38,-.075,.84,.18],
    [136.2,'UFU','bmb',.43,0,.78,.3],
    [140,'FUF','sms',.43,0,.82,.22],
    [143.55,'BRB','mbm',.37,-.07,.82,.18],
    [147.05,'UFU','bvb',.43,0,.78,.3],
    [151.3,'FUF','sbs',.43,0,.8,.22],
    [156.7,'UFU','vsv',.43,0,.78,.24],
    [160.2,'LNL','sgs',.23,.07,1.02,.26],
    [162.9,'RBRBR','bmbmb',.37,-.025,.84,.18],
  ])row(t,pattern,dyes,y,arch,power,stagger)
  // Two banks answer the silver finale before its high crowns.
  pairAccent(put,166.1,'fan',.18,.45,ice,.75,.28)
  pairAccent(put,164.2,'waterburst',.34,.42,mint,.75,.24)
  row(167,'SWNWS','bsbsb',.205,.083,1.16)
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
    const crown=['LMKML','XNSNX','GWHWG'][i]
    row(t,['DPHHHPD','RRSVSRR','XNGVGNX'][i],high,.23,.13,i===2?1.13:.94)
    row(t+3.3,'PPPPP',low,.4,-.17,1.16)
    row(t+6.5,['FFFFF','UUUUU','FFFFF'][i],high,.39,0,.92)
    row(t+9.6,crown,high+accent+high+accent+high,.2,.105,1.17)
    row(t+9.6,'FF',low,.38)
    row(t+12.3,'RRRRR',accent,.4,-.12,1.04,1.30)
    row(t+16.8,['XDXDX','PDBDP','HHHHH'][i],low,.25,.1,1.13)
    row(t+20.8,['SSS','HHH','MMM'][i],accent,.24,.07,1.22)
    row(t+20.8,'UUUUU',high,.39,0,.91)
    row(t+23.3,'PDDP',low,.33,-.08,1.13,1.65)
    row(t+27.1,['RVR','GSG','XKX'][i],accent,.21,.04,1.24)
    row(t+29.2,'GNLNG',high,.215,.15,1.12,.95)
    row(t+30,'FF',low,.36)
    row(t+32.2,['XTXTX','BMBMB','STSTS'][i],accent,.37,-.125,1.12,1.12)
    row(t+36.1,['HHH','SSS','GGG'][i],high,.225,.05,1.18)
    row(t+39.6,'UUUUUUU',low,.4,0,.82,i===1?1:-1)
    row(t+41.6,['CNC','WLW','KVK'][i],high,.22,.035,1.12,1.12)
    row(t+44.0,'DPBPD',accent,.39,-.09,1.12,1.10)
    row(t+48,'RRRR',high,.23,.1,1.05,-1.40)
    row(t+54.2,['HHH','SSS','HHH'][i],low,.26,.035,1.13)
    row(t+54.2,'FFFFF',high,.395,0,.9,.22)
    row(t+57.3,'XXXX',accent,.36,-.13,1.12,-.95)
    row(t+59.9,['SSS','MMM','TTT'][i],high,.22,.045,1.17)
    row(t+62.9,'DPVBVPD',low,.22,.175,1.05,1.05)
    row(t+66.0,['MMMMM','GGGGG','TTTTT'][i],high,.34,-.11,1.1,.50)
    row(t+70.4,'UUUUUUU',accent,.4,0,.92,.62)
    row(t+73.2,['HHH','PPP','RRR'][i],low,.24,.03,1.19)
    row(t+75.7,['SVS','HHH','WLW'][i],high,.215,.045,1.19)
    row(t+77.4,'RDRDR',low,.4,-.15,1.11,.7)
    row(t+81.6,'FF',accent,.39)
    row(t+83.8,['MNM','GLG','XVX'][i],accent,.21,.045,1.17,.4)
    row(t+86.6,['DLBLD','DNBND','DLBLD'][i],high,.28,.035,1.12,-.7)
    row(t+89.5,'UUUUU',low,.36,0,.95)
    // A quick rising answer between the long crown and following act.
    if(i!==2)row(t+27.9,'UFU',low,.43,0,.80,.18)
    row(t+80.05,'FUF',accent,.43,0,.79,-.26)
  }
  row(281.3,'WLVLW','g',.245,.06,1.12,.38)
  // Layer a brief mirrored shimmer beneath the final gold canopy.
  pairAccent(put,284,'fan',.17,.45,gold,.78,.28)
  pairAccent(put,284.4,'waterburst',.34,.45,rose,.76,.25)
  row(283.0,'LNL','gsg',.23,.05,.95,.20)
  row(285.2,'RBRBR','rg',.36,-.04,.79,.18)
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
  // Gold invitation, then a warm airborne prelude. Leave both numbers
  // independent in the sky, with the show accelerating into celebration.
  row(-flightTime(),'FFFFF','g',.37,0,.92)
  row(0,'GDVDG','gsgsg',.22,.15,1.12,.24)
  row(1.65,'UFU','g',.43,0,.82,-.24)
  row(3.1,'RBRBR','sbsbs',.34,-.07,.90,.18)
  row(4.9,'LNL','gsg',.24,.06,1.03)
  row(7,'UUUUU','g',.39,0,.92,.32)
  const digits=(at,year,color)=>{
    for(let i=0;i<year.length;i++)put(at,'digit'+year[i],.23+i*.18,.27,color,1)
  }
  digits(14,'2026','#ffbe62')
  // The old year fades to a compact blue-and-silver crossing. The aerial
  // shapes expire before the 2027 tableau opens.
  row(21.05,'RDR','sbs',.32,-.06,1.00,.18)
  row(22.3,'FFF','s',.39,0,.85)
  row(23.25,'UUU','b',.43,0,.80,.26)
  digits(29,'2027','#d8edff')
  row(36.1,'DPHPD','smsms',.26,.12,1.04,.36)
  row(37.4,'UFU','bmb',.43,0,.81,.20)
  row(38.9,'XBX','bvs',.32,-.045,.91,.22)
  row(40.9,'HTH','rpr',.27,.045,1.08)
  row(41.7,'FUFUF','gsgsg',.42,0,.82,.18)
  row(43.1,'LNVNL','gsgsg',.21,.10,1.06,.24)
  row(44.5,'RRR','bvs',.35,-.095,.96,.15)
  row(45.8,'FFF','gsg',.43,0,.76,.25)
  row(47,'GMKMG','gsgsg',.205,.1,1.2)
  row(47,'UFUFUFU','g',.4,0,.84)
}

export const festivals=[
  {id:'letter',name:'晚风来信',scene:'reed-bank',description:'双层红牡丹、虹彩金星与水岸金扇相互追逐；爱心、锦柳和二重爆层层推向金红终章。',cues:compose(letter)},
  {id:'crossing',name:'星河渡口',scene:'tekapo',description:'蓝绿星环、游星与土星错时接力，银雨与双层牡丹逐幕汇聚，三层水天星阵收束。',cues:compose(crossing)},
  {id:'mirror',name:'天空之镜',scene:'uyuni',description:'金红、蓝绿、玫金三幕交替，双层冠与游星从镜面两翼聚拢、回荡，最后水天叠彩。',cues:compose(mirror)},
  {id:'new-year',name:'岁序新章',scene:'uyuni',description:'暖金告别2026，银白迎接2027；保留两幕数字留白，以游星、银雨、金柳与二重爆奔向新年。',cues:compose(newYear)},
  ...cinematicShows,
  victoriaHarbour
]
