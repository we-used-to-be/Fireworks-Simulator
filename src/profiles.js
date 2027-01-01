import {flowerSpec} from './format.js'
import {chrysanthemum,random,SHOW,burnAge} from './show.js'

export const defaultKind='chrysanthemum'
// The generator, never downloaded from a show file, owns the trajectory.
export const shapes=Object.freeze({
  chrysanthemum:{name:'金菊',slot:9.5,tail:1,tint:[1,.52,.19],rate:1,grain:23},
  peony:{name:'牡丹',slot:7,tail:.16,tint:[1,.175,.32],rate:1.26,grain:3},
  willow:{name:'垂柳',slot:11,tail:1.58,tint:[1,.59,.16],rate:.83,grain:16},
  ring:{name:'星环',slot:7.5,tail:.16,tint:[.15,.82,1],rate:1.14,grain:2},
  cascade:{name:'瀑布',slot:10,tail:1.02,tint:[.47,.74,1],rate:.94,grain:19},
  saturn:{name:'土星',slot:8.5,tail:.19,tint:[.12,.55,1],rate:.93,grain:9},
  waterburst:{name:'水上花火',slot:6,tail:.73,tint:[1,.34,.12],rate:.91,grain:13,low:true},
  mille:{name:'千轮菊',split:.74,slot:9.5,tail:.23,tint:[.96,.28,.61],rate:1.18,grain:22},
  cross:{name:'交叉星',split:.74,slot:9,tail:.59,tint:[.24,1,.72],rate:1.06,grain:8},
  shifting:{name:'变色菊',slot:9.5,tail:.72,tint:[1,.34,.08],rate:1.02,grain:15},
  bees:{name:'游星',slot:9,tail:.31,tint:[.87,1,.23],rate:1.3,grain:7},
  fan:{name:'凤尾',slot:5.5,tail:1.1,tint:[1,.62,.22],rate:1.21,grain:14,low:true},
  brocade:{name:'锦冠',slot:11,tail:1.68,tint:[1,.58,.12],rate:.7,grain:24},
  heart:{name:'爱心',slot:8,tail:.17,tint:[1,.045,.17],rate:1.11,grain:7},
  ...Object.fromEntries(Array.from({length:10},(_,digit)=>['digit'+digit,{
    name:'数字 '+digit,digit,slot:10,tail:.07,tint:[1,.65,.28],rate:1.05,grain:12
  }])),
  goldwillow:{name:'金色锦柳',slot:8.5,tail:1.54,tint:[1,.55,.15],rate:.9,grain:16},
  doublepeony:{name:'环形双层牡丹',slot:8.5,tail:.21,tint:[1,.18,.37],rate:1.1,grain:7},
  silverrain:{name:'银色闪烁星雨',slot:10,tail:.62,tint:[.77,.90,1],rate:1.0,grain:14},
  // The retired v1 jellyfish ID still migrates to silverrain.
  jellyrise:{name:'水母烟花',slot:9.5,tail:.48,tint:[.10,.76,1],rate:1.27,grain:6,low:true},
  supernova:{name:'万星二重爆',split:1.34,slot:11,tail:.82,tint:[1,.52,.105],rate:.83,grain:16},
  goldcluster:{name:'金色裂星簇',split:1.14,slot:10.5,tail:.65,tint:[1,.67,.22],rate:1.04,grain:12}
})
export const styleIds=Object.fromEntries(Object.keys(shapes).map((name,i)=>[name,i]))
export const riseTimes=Object.freeze([0,.23,.51,.72,1.02,1.26,1.48,1.82,2.09,2.31,2.63,2.92,3.22])
function particles(shape){
  if(shape===defaultKind)return chrysanthemum()
  const rand=random(SHOW.seed+styleIds[shape]*41)
  const stars=[]
  function star(x,y,z,k,life,lag=0,offset=0){
    stars.push({velocity:[x,y,z,k],fuel:[life,lag,rand(),0],offset,
      grain:[rand(),rand(),rand(),rand()]})
  }
  const tau=2*Math.PI
  if(shapes[shape].digit!==undefined){
    // A single screen-facing glyph. Equal-distance star spacing keeps the
    // stroke readable while the same ballistic expansion drives every digit.
    const glyphs=[
      [[-.48,.76],[-.24,1],[.24,1],[.48,.76],[.57,.42],[.57,-.42],[.48,-.76],[.24,-1],[-.24,-1],[-.48,-.76],[-.57,-.42],[-.57,.42],[-.48,.76]],
      [[-.38,.56],[0,1],[0,-1],[[-.42,-1],[.42,-1]]],
      [[-.55,.65],[-.35,.92],[0,1],[.36,.91],[.55,.61],[.48,.23],[-.55,-1],[.57,-1]],
      [[-.52,.83],[-.28,1],[.28,.96],[.55,.65],[.42,.25],[.06,0],[-.10,0],[.32,-.05],[.57,-.43],[.5,-.78],[.23,-1],[-.27,-.96],[-.55,-.76]],
      [[.28,1],[-.60,-.34],[.59,-.34],[[.31,1],[.31,-1]]],
      [[.53,1],[-.48,1],[-.55,.08],[-.18,.24],[.23,.21],[.53,-.05],[.56,-.50],[.35,-.86],[0,-1],[-.37,-.88],[-.55,-.65]],
      [[.48,.94],[.03,1],[-.34,.74],[-.54,.24],[-.57,-.42],[-.42,-.82],[-.09,-1],[.31,-.93],[.55,-.64],[.55,-.25],[.34,.04],[-.03,.15],[-.38,.02],[-.56,-.31]],
      [[-.56,1],[.57,1],[-.27,-1]],
      [[0,1],[.34,.92],[.52,.68],[.47,.34],[.17,.07],[-.36,-.18],[-.57,-.52],[-.45,-.85],[-.17,-1],[.22,-.97],[.49,-.74],[.56,-.43],[.33,-.15],[-.19,.11],[-.47,.37],[-.52,.69],[-.32,.94],[0,1]],
      [[-.48,-.94],[-.03,-1],[.34,-.74],[.54,-.24],[.57,.42],[.42,.82],[.09,1],[-.31,.93],[-.55,.64],[-.55,.25],[-.34,-.04],[.03,-.15],[.38,-.02],[.56,.31]]
    ]
    const path=glyphs[shapes[shape].digit]
    const lines=[]
    let line=[]
    for(const point of path){
      if(Array.isArray(point[0])){lines.push(line,point);line=[]}
      else line.push(point)
    }
    if(line.length)lines.push(line)
    for(const points of lines)for(let j=1;j<points.length;j++){
      const [ax,ay]=points[j-1],[bx,by]=points[j]
      const count=Math.max(2,Math.ceil(Math.hypot(bx-ax,by-ay)*33))
      for(let i=0;i<count;i++){
        const t=(i+.5)/count
        // Two offset samples form a sparkling, lightly feathered stroke,
        // not a filled slab or a second concentric glyph.
        for(const side of [-1,1])star((ax+(bx-ax)*t)*39+(rand()-.5)*1.7+side*.85,
          (ay+(by-ay)*t)*39+(rand()-.5)*1.7,0,.94,3.18+rand()*.26)
      }
    }
  }else if(shape==='goldwillow'){
    // Natural three-dimensional fan of arcing filaments: irregular layers
    // fall and burn away independently, never a screen-facing outline.
    for(let i=0;i<240;i++){
      const a=i*2.399963+(rand()-.5)*.31,z=(i+rand())/240*2-1
      const d=Math.sqrt(1-z*z),reach=44+rand()*18
      star(Math.cos(a)*d*reach,19+z*25,Math.sin(a)*d*reach,
        .55+rand()*.23,2.58+rand()*.80,rand()*.15)
    }
  }else if(shape==='doublepeony'){
    // Two loose spherical populations with separate radii and burn envelopes.
    // Rotating and projecting these points reveals depth, not a rigid circle.
    for(const [n,radius,layer] of [[198,65,0],[102,30,1]]){
      for(let i=0;i<n;i++){
        const a=i*2.399963+(rand()-.5)*.22,z=(i+rand())/n*2-1
        const d=Math.sqrt(1-z*z),r=radius*(.90+rand()*.17)
        star(Math.cos(a)*d*r,Math.sin(a)*d*r,z*r,.87+rand()*.16,
          2.28+rand()*.70,layer?.06+rand()*.09:rand()*.045)
        stars.at(-1).fuel[3]=layer
      }
    }
  }else if(shape==='silverrain'){
    // Several radii of bright points spread into atmospheric falling rain.
    // Delayed scattered flashes and differing lives avoid a mechanical edge.
    for(let i=0;i<270;i++){
      const a=i*2.399963+(rand()-.5)*.38,z=(i+rand())/270*2-1
      const d=Math.sqrt(1-z*z),r=32+rand()*37
      star(Math.cos(a)*d*r,9+Math.sin(a)*d*r*.72,z*r,
        .65+rand()*.33,2.62+rand()*1.13,rand()*.38)
    }
  }else if(shape==='jellyrise'){
    // Every little bloom has a separate launch. The stars within it share
    // a curved, rising centre and expand in their own local coordinates.
    const fan=[-7,14,-25,28,1,-15,22,-32,9,31,-11,19,-3]
    for(const [i,start] of riseTimes.entries()){
      const vx=fan[i]*1.09,vy=53+rand()*16,vz=(rand()-.5)*16,k=.43+rand()*.13
      const life=2.21+rand()*.54,lag=burnAge(start),spin=rand(),tone=(i*5%13)/12
      function fleck(x,y,z,layer,duration){
        star(vx,vy,vz,k,duration,lag)
        const p=stars.at(-1)
        p.fuel[2]=tone;p.fuel[3]=layer;p.grain[0]=spin
        p.origin=[x,y,z]
      }
      fleck(0,.5,0,2,life)
      const radius=4.7+rand()*2.1
      for(let j=0;j<32;j++){
        const a=j*2.399963,h=j<16?.06*rand():(j-16+rand())/16
        const r=radius*Math.sqrt(1-h*h)
        fleck(Math.cos(a)*r,radius*h*.81,Math.sin(a)*r,1,life*(.84+.16*rand()))
      }
      for(let j=0;j<7;j++){
        const a=j*tau/7
        fleck(Math.cos(a)*radius*.58,-.7-rand()*1.8,Math.sin(a)*radius*.58,0,life*(.85+.2*rand()))
      }
    }
  }else if(shape==='supernova'){
    // Sparse bright carriers open first. Each releases a dense swarm at
    // its actual 3-D position, retaining part of its residual velocity.
    const count=64,children=24,k=.74
    for(let i=0;i<count;i++){
      const a=i*2.399963+(rand()-.5)*.21,z=1-2*(i+rand())/count
      const speed=i%5===0?38+rand()*16:68+rand()*14
      const r=Math.sqrt(1-z*z)*speed
      const v=[r*Math.cos(a),r*Math.sin(a)+5,speed*z]
      const lag=burnAge(shapes.supernova.split+rand()*.115)
      const drag=Math.exp(-lag*k),f=(1-drag)/k
      const origin=[v[0]*f,v[1]*f-SHOW.gravity*(lag-f)/k,v[2]*f]
      star(...v,k,lag+.32)
      const turn=rand()*tau
      for(let j=0;j<children;j++){
        const angle=turn+j*2.399963,q=1-2*(j+rand())/children
        const energy=11+rand()*17,d=energy*Math.sqrt(1-q*q)
        const carry=drag*(.18+rand()*.13)
        star(d*Math.cos(angle)+v[0]*carry,d*Math.sin(angle)+(v[1]-SHOW.gravity*f)*carry,
          q*energy+v[2]*carry,.89+rand()*.25,1.73+rand()*1.09,lag)
        const p=stars.at(-1)
        p.fuel[3]=1
        p.origin=origin
      }
    }
  }else if(shape==='goldcluster'){
    // Sparse 3-D crown: small individual bouquets remain legible in the
    // gaps, rather than becoming the dense cloud of the supernova effect.
    const groups=32,k=.74
    for(let i=0;i<groups;i++){
      const angle=i*2.399963+(rand()-.5)*.26,z=1-2*(i+rand())/groups
      const speed=i%7===0?48+rand()*12:68+rand()*12
      const r=Math.sqrt(1-z*z)*speed
      const v=[r*Math.cos(angle),r*Math.sin(angle)+4,speed*z]
      const lag=burnAge(shapes.goldcluster.split+rand()*.24)
      const drag=Math.exp(-lag*k),f=(1-drag)/k
      const origin=[v[0]*f,v[1]*f-SHOW.gravity*(lag-f)/k,v[2]*f]
      star(...v,k,lag+.22)
      const pulse=rand(),turn=rand()*tau,size=11.6+rand()*6.0
      for(let j=0;j<12;j++){
        const a=turn+j*2.399963,q=1-2*(j+.5)/12
        // A warm small central point and 11 softly spread 3-D petals, with
        // slightly differing reaches and local lifetimes in the same bouquet.
        const energy=j===0?0:size*(.77+rand()*.38),d=energy*Math.sqrt(1-q*q)
        const carry=drag*.43
        star(d*Math.cos(a)+v[0]*carry,d*Math.sin(a)+(v[1]-SHOW.gravity*f)*carry,
          q*energy+v[2]*carry,1.12,1.78+rand()*.70,lag)
        const p=stars.at(-1)
        p.fuel[3]=j===0?2:1
        p.grain[3]=pulse
        p.origin=origin
      }
    }
  }else if(shape==='waterburst'||shape==='fan'){
    for(let i=0;i<360;i++){
      const fan=shape==='fan'
      const angle=fan?.38+(i%9)*.2977+(rand()-.5)*.036:Math.PI*(i+rand())/360
      const z=fan?(rand()-.5)*.16:rand()*1.8-.9
      const s=(fan?67:57)*(.76+.29*rand()),r=s*Math.sqrt(1-z*z)
      star(Math.cos(angle)*r,Math.sin(angle)*r,z*s,fan?.64:.88,1.63+rand()*.81,fan?(i%9)*.056+rand()*.16:rand()*.04)
    }
  }else if(shape==='mille'||shape==='cross'){
    // Each child starts exactly where the parent reaches its split time.
    const cross=shape==='cross',groups=cross?36:44
    for(let i=0;i<groups;i++){
      const angle=i*2.399963,r=19+38*Math.sqrt(i/groups)
      const x=Math.cos(angle)*r,y=Math.sin(angle)*r+4,z=rand()*32-16
      const lag=shapes[shape].split+rand()*(cross?.12:.48),k=.74,f=(1-Math.exp(-lag*k))/k
      star(x,y,z,k,lag+.22)
      const origin=[x*f,y*f-SHOW.gravity*(lag-f)/k,z*f]
      for(let j=0;j<(cross?8:18);j++){
        const a=cross?Math.PI/4+j*Math.PI/2:j*2.399963
        const vz=cross?0:1.8*j/17-.9
        const s=(cross?(j<4?24:16):14)*Math.sqrt(1-vz*vz)
        star(s*Math.cos(a),s*Math.sin(a),vz*13,.91,1.04+rand()*.38,lag)
        stars.at(-1).origin=origin
      }
    }
  }else if(shape==='bees'||shape==='brocade'||shape==='shifting'){
    const n=shape==='bees'?108:416
    for(let i=0;i<n;i++){
      const a=i*2.399963,z=2*(i+rand())/n-1
      const crown=shape==='brocade',s=(crown?47:shape==='bees'?41:55)*(.83+.2*rand())
      const r=Math.sqrt(1-z*z)*s
      star(Math.cos(a)*r,Math.sin(a)*r+(crown?10:0),z*s,crown?.53:.88,
        (crown?3.72:2.24)+rand()*.52,rand()*.07)
    }
  }else if(shape==='ring'){
    // Project an inclined circle. Rotate in the image plane so no view is edge on.
    for(let i=0;i<148;i++){
      const a=tau*i/148, s=53+rand()*2
      star(s*Math.cos(a),s*.68*Math.sin(a),s*.733*Math.sin(a),.94,1.45+.41*rand(),.035*rand())
    }
  }else if(shape==='cascade'){
    for(let i=0;i<62;i++){
      const x=(i/61-.5)*83,lag=i/61*.64+rand()*.18
      for(let j=0;j<6;j++)star(rand()*3-1.5,-2-rand()*14,rand()*9-4.5,
        .35+rand()*.18,2.16+rand()*.87,lag+rand()*.14,x)
    }
  }else if(shape==='saturn'){
    // A spherical shell inside a separate, inclined annulus.
    for(let i=0;i<220;i++){
      const z=1-2*(i+.5)/220,a=i*2.399963,s=30+rand()*3,r=s*Math.sqrt(1-z*z)
      star(Math.cos(a)*r,Math.sin(a)*r,z*s,.94,2.36+rand()*.52)
    }
    for(let i=0;i<194;i++){
      const a=tau*i/194,r=68+rand()*3,x=r*Math.cos(a),y=r*.29*Math.sin(a)
      star(.94*x-.342*y,.342*x+.94*y,r*.957*Math.sin(a),.94,2.44+rand()*.46)
      stars.at(-1).fuel[3]=1
    }
  }else if(shape==='heart'){
    // One screen-facing heart plane, not concentric contours. Sample the edge
    // by arc length, then jitter a regular grid inside the exact same outline.
    const outlineY=a=>13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2.5
    // Keep the two original lobes. The lower flanks are tangent straight
    // segments leading into a circular cap at the original rounded height.
    const shoulder=2.04,tip=-11.47
    const sideX=16*Math.sin(shoulder)**3,sideY=outlineY(shoulder)
    const dx=48*Math.sin(shoulder)**2*Math.cos(shoulder)
    const dy=-13*Math.sin(shoulder)+10*Math.sin(2*shoulder)+6*Math.sin(3*shoulder)+4*Math.sin(4*shoulder)
    const slope=dy/dx,intercept=sideY-slope*sideX
    const hyp=Math.hypot(1,slope),radius=(tip-intercept)/(hyp-1)
    const centreY=tip+radius,halfAngle=Math.atan(slope)
    const capX=radius*Math.sin(halfAngle),capY=centreY-radius*Math.cos(halfAngle)
    const sideLength=Math.hypot(sideX-capX,sideY-capY),capLength=radius*halfAngle
    const path=[]
    let length=0
    for(let i=0;i<=512;i++){
      const a=tau*i/512,b=Math.min(a,tau-a)
      let x=16*Math.sin(a)**3,y=outlineY(a)
      if(b>shoulder){
        const at=(b-shoulder)/(Math.PI-shoulder)*(sideLength+capLength)
        if(at<sideLength){
          const f=at/sideLength
          x=sideX+f*(capX-sideX)
          y=sideY+f*(capY-sideY)
        }else{
          const theta=Math.max(0,halfAngle-(at-sideLength)/radius)
          x=radius*Math.sin(theta)
          y=centreY-radius*Math.cos(theta)
        }
        if(a>Math.PI)x=-x
      }
      if(i)length+=Math.hypot(x-path[i-1].x,y-path[i-1].y)
      path.push({x,y,length})
    }
    const emit=(x,y)=>star(x*3,y*3,(rand()-.5)*1.2,.94,2.14+rand()*.48)
    let j=1
    for(let i=0;i<104;i++){
      const at=i*length/104
      while(path[j].length<at)j++
      const a=path[j-1],b=path[j],f=(at-a.length)/(b.length-a.length)
      emit(a.x+f*(b.x-a.x),a.y+f*(b.y-a.y))
    }
    function inside(x,y){
      let result=false
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i]
        if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)result=!result
      }
      return result
    }
    // The lattice gives an even sprinkling; jitter avoids visible grid rows.
    for(let y=-14;y<16;y+=1.8){
      for(let x=-16;x<16;x+=1.8){
        const u=x+(rand()-.5)*1.15,v=y+(rand()-.5)*1.15
        if(inside(u,v))emit(u,v)
      }
    }
  }else{
    const willow=shape==='willow', n=willow?212:312
    for(let i=0;i<n;i++){
      const a=i*2.399963+rand()*.08,z=(i+rand())/n*2-1,d=Math.sqrt(1-z*z)
      if(willow){
        const s=22+rand()*6
        star(Math.cos(a)*d*s,6+z*19,Math.sin(a)*d*s,.37+rand()*.18,3.1+rand()*.87,rand()*.055)
      }else{
        const s=58+rand()*5
        star(Math.cos(a)*d*s,Math.sin(a)*d*s,z*s,.91+rand()*.12,2.18+rand()*.43,rand()*.038)
      }
    }
  }
  return stars
}
// Representative ages for the live thumbnail of each natural shape.
export function naturalPreviewAge(t,shape){
  const f=Math.max(0,Math.min(1,(t-.27)/1.82))
  if(shape==='jellyrise')return .85+2.57*f
  if(shape==='supernova')return .42+2.34*f
  if(shape==='goldcluster')return .89+1.68*f
  return shape==='goldwillow'?1.2+.83*f:shape==='silverrain'?1.05+1.05*f:.80+.65*f
}
// Each trusted shape has a canonical generator identity. Aliases only vary uniforms.
const shapeGenerators=Object.fromEntries(Object.keys(shapes).map(shape=>[shape,()=>particles(shape)]))
export const shellProfiles=Object.create(null)
export function registerFlower(spec){
  const {id,name,shape,tint,tail}=flowerSpec(spec,shapes)
  const base=shapes[shape]
  shellProfiles[id]={...base,id,name,shape,tint:tint??base.tint,tail:tail??base.tail,generate:shapeGenerators[shape]}
}
for(const [id,p] of Object.entries(shapes))registerFlower({id,name:p.name,shape:id})
export function isSupported(kind){
  return typeof kind==='string'&&Object.hasOwn(shellProfiles,kind)
}
export const flightTime=kind=>shellProfiles[kind??defaultKind].low?0:SHOW.burst-SHOW.lift
export const lifetime=kind=>shellProfiles[kind??defaultKind].slot

// Pair a dominant colour with a smaller population of contrasting stars.
const gold=[1,.49,.095],silver=[.74,.91,1],jade=[.06,1,.58],rose=[1,.065,.24]
const ice=[.09,.51,1],lilac=[.62,.18,1],peach=[1,.31,.18]
const palettes={
  chrysanthemum:[[gold,rose],[gold,jade],[peach,silver]],
  peony:[[rose,gold],[lilac,rose],[jade,silver]],
  willow:[[gold,peach],[silver,gold],[jade,gold]],
  ring:[[ice,silver],[rose,ice],[jade,lilac]],
  cascade:[[silver,ice],[gold,silver],[lilac,ice]],
  saturn:[[ice,gold],[rose,silver],[lilac,jade]],
  heart:[rose,peach,gold,silver,jade,ice,lilac].map(color=>[color,color]),
  waterburst:[[gold,ice],[rose,gold],[ice,silver]],
  mille:[[rose,jade],[gold,rose],[lilac,silver]],
  cross:[[jade,ice],[peach,silver],[gold,lilac]],
  shifting:[[gold,jade],[rose,ice],[ice,lilac]],
  bees:[[jade,gold],[ice,silver],[rose,gold]],
  fan:[[gold,peach],[rose,silver],[silver,ice]],
  brocade:[[gold,silver],[peach,gold],[gold,rose]],
  goldwillow:[[gold,[1,.78,.26]],[gold,peach],[[1,.63,.22],[1,.87,.45]]],
  doublepeony:[[rose,gold],[lilac,silver],[ice,peach]],
  silverrain:[[silver,[.91,.98,1]],[silver,silver],[[.85,.92,1],[.70,.84,1]]],
  jellyrise:[[jade,lilac],[ice,rose],[lilac,peach]],
  supernova:[[gold,silver],[lilac,silver],[rose,gold]],
  goldcluster:[[[1,.64,.19],[1,.88,.49]],[[1,.73,.27],[1,.93,.66]],[[1,.56,.12],[1,.81,.38]]]
}
export function appearance(kind=defaultKind,draw){
  const choices=Object.hasOwn(palettes,kind)?palettes[kind]:shellProfiles[kind]?.digit!==undefined&&kind===shellProfiles[kind].shape?[[gold,gold],[silver,silver],[rose,rose]]:null
  const color=draw(),shape=draw(),speed=draw()
  // Imported flowers keep their authored tint. Smoke always fades within the slot.
  const palette=kind==='heart'?choices[Math.floor(color*choices.length)]:choices&&color<.66?choices[Math.floor(color/.66*choices.length)]:null
  const stretch=shape<.3?.72:shape<.65?1:1.42
  const duration=(lifetime(kind)-flightTime(kind))*(speed<.25?.56:speed<.65?.79:.99)
  return {palette,variation:speed*2-1,smoke:[draw()*256,stretch,(draw()-.5)*1.5,duration]}
}
