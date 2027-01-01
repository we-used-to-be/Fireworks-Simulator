import * as T from 'three'
import {styleIds,flightTime,lifetime} from './profiles.js'
import {burnAge} from './director.js'
import {random, SHOW} from './show.js'

// The prior slot limits are part of the v1 score format. Fade the new
// longer visual trails before the scheduled slot expires, even with custom
// maximum-length trails, rather than removing still-bright particles.
const naturalFades=['goldwillow','doublepeony','silverrain','jellyrise','supernova','goldcluster'].map(kind=>{
  const end=burnAge(lifetime(kind)-flightTime(kind))
  return `if(style==FX_${kind})flux*=1.-smoothstep(${(end-.45).toFixed(5)},${end.toFixed(5)},sec);`
}).join('\n')

// A single half-float target holds the direct view above the horizon and a
// second projection of the same world-space geometry below it.
const vertex=`
uniform float sec,focus,waterLine,mirrorScale;
uniform vec2 size;
uniform vec3 centre;
uniform float eye, spread, phase, exposure;
attribute vec4 velocity,fuel,grain;
attribute float mirror;
attribute vec3 origin;
attribute float particleRank;
uniform float particleCutoff,particleFeather;
uniform float tailLength,softLight,drift,variation;
uniform bool customTint,detail,liRiver;
uniform int style;
${Object.entries(styleIds).map(([name,id])=>'const int FX_'+name+'='+id+';').join('\n')}
uniform vec3 pigment,accent;
varying vec2 local;
varying vec3 flux;
varying float head;
float hash(float n){return fract(sin(n)*43758.5453);}
vec3 trajectory(float t){
  float k=velocity.w;
  float f=(1.-exp(-k*t))/k;
  // Only free shells vary ballistically. Split shells must keep the authored
  // parent/child junction, and the letterforms their common expansion rate.
  vec3 vel=velocity.xyz;
  if(style==FX_chrysanthemum||style==FX_peony||style==FX_willow||
     style==FX_goldwillow||style==FX_brocade||style==FX_doublepeony||
     style==FX_silverrain||style==FX_shifting){
    vel*=1.+variation*(grain.x-.46)*.135;
    vel.x+=variation*1.9*(grain.y-.5);
  }
  vec3 delta=origin+vel*f;
  if(style==FX_jellyrise){
    // The entire small bloom ascends. Independent spin, drift and release
    // times keep neighbouring crowns from moving as a single sheet.
    float turn=grain.x*6.283+phase+t*(2.45+grain.x*1.7);
    float open=smoothstep(.12,.59,t);
    vec3 crown=origin;
    crown.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*origin.xz;
    crown.y+=.27*crown.z;
    delta=vel*f+open*crown;
    delta.x+=smoothstep(0.,.52,t)*sin(turn*1.34)*(1.42+.76*t);
    delta.z+=open*cos(turn)*1.84;
  }
  if(style==FX_bees){
    float turn=grain.w*6.28+t*(6.+grain.x*4.);
    delta+=smoothstep(.32,1.25,t)*vec3(sin(turn),cos(turn*.8),sin(turn*.6))*5.;
  }
  mat2 rotation=mat2(cos(phase),sin(phase),-sin(phase),cos(phase));
  bool digit=style>=FX_digit0&&style<=FX_digit9;
  // Keep the designed outline facing the spectator, even near the edges.
  if(style==FX_saturn||style==FX_heart||style==FX_jellyrise||digit){
    if(style==FX_saturn&&centre.x>0.)delta.x=-delta.x;
    delta.xy+=delta.z*vec2(centre.x,centre.y-eye)/centre.z;
  }else if(style==FX_ring)delta.xy=rotation*delta.xy;
  else if(style!=FX_cascade&&style!=FX_fan&&style!=FX_cross)delta.xz=rotation*delta.xz;
  float fallScale=style==FX_goldwillow?1.65:style==FX_silverrain?1.43:1.;
  float carry=t-f;
  if((style==FX_mille||style==FX_cross||style==FX_supernova||style==FX_goldcluster)&&fuel.y>.5)
    carry+=fuel.y-(1.-exp(-.74*fuel.y))/.74;
  return centre + (delta + vec3(0.,-${SHOW.gravity}/k*fallScale*(t-f),0.))*spread
    +vec3(${SHOW.wind}*drift*carry,0.,0.);
}
vec2 projectPoint(vec3 p){
  float scale=mirror<0.?mirrorScale:1.;
  return vec2(size.x*.5,waterLine*size.y)+focus*vec2(p.x,(p.y*mirror-eye)*scale)/p.z;
}
vec3 rise(float t){
  float f=clamp(1.+t/${(SHOW.burst-SHOW.lift).toFixed(3)},0.,1.);
  float x=liRiver?mix(.22*centre.x,centre.x,f):centre.x-5.*(1.-f);
  return vec3(x+f*(1.-f)*(.52*sin(f*11.)+variation*4.),centre.y*f*(1.78-.78*f),centre.z+2.-2.*f);
}
void main(){
  float u=position.x, index=position.z;
  vec3 a,b;
  float width=1.;
  head=0.;flux=vec3(0.);
  gl_Position=vec4(2.,2.,0.,1.);
  bool digit=style>=FX_digit0&&style<=FX_digit9;
  float age=sec-fuel.y;
  float seed=grain.w;
  if(fuel.w<0.){
    // A comet and discrete, drifting cinders released along the path.
    float e=fuel.x;
    if(fuel.w< -1.5){
      if(sec<-${(SHOW.burst-SHOW.lift).toFixed(3)}||sec>.02)return;
      a=rise(sec);b=rise(sec-.022);
      width=3.7;
      flux=vec3(5.8,3.2,1.15)*(1.+.25*sin(sec*56.));
    }else{
      float dt=sec-e;
      if(dt<0.||dt>grain.z)return;
      vec3 v=vec3(velocity.x+drift*dt*1.08,velocity.y-4.9*dt,velocity.z);
      a=rise(e)+v*dt;
      b=rise(e)+v*max(0.,dt-.023);
      width=.75+grain.y*1.1;
      flux=vec3(3.5,1.38,.28)*pow(max(0.,1.-dt/grain.z),2.)*(.33+grain.x);
    }
    head=1.;
  }else{
    if(age<0.||age>fuel.x+.75)return;
    float life=age/fuel.x;
    float layer=fuel.w;
    float brightness=(.51+grain.y*.98)*(layer>1.5?.44:1.);
    float sparkle=1.+(.122+.28*smoothstep(.55,.98,life))*sin(grain.w*53.+age*(19.+grain.x*12.));
    float dim=1.-smoothstep(.53+.14*grain.x,1.,life);
    vec3 warm=mix(vec3(1.,.365,.071),vec3(1.,.86,.59),fuel.z);
    if(layer>.5&&layer<1.5)warm=mix(vec3(.54,.82,1.),vec3(.94,.99,1.),grain.y);
    vec3 ember=vec3(1.,.265,.047);
    vec3 dye=(layer>.5&&layer<1.5)||(layer<.5&&grain.w<.24)?accent:pigment;
    if(style==FX_saturn||style==FX_doublepeony)dye=layer>.5?accent:pigment;
    if(style==FX_heart||digit)dye=pigment;
    if(style==FX_jellyrise){
      dye=mix(pigment,accent,smoothstep(.28,.72,fuel.z));
      if(abs(fuel.z-.5)<.11&&distance(pigment,accent)>.15)dye=vec3(1.,.54,.12);
      if(layer>1.5)brightness*=2.4;
      else if(layer>.5)brightness*=.67*smoothstep(.14,.48,age);
      else brightness*=.68;
    }
    if(style==FX_supernova){
      if(layer<.5){
        dye=pigment;
        dim=1.-smoothstep(.78,1.,life);
        brightness*=1.54;
      }else{
        dye=mix(accent,pigment,step(.76,grain.z));
        float pulse=.5+.5*sin(seed*87.+age*(8.+grain.x*17.));
        sparkle=(.64+1.14*pow(pulse,4.))*(1.+.54*(1.-smoothstep(.02,.26,age)));
      }
    }
    if(style==FX_goldcluster){
      if(layer<.5){
        dye=pigment;
        // Bright opener, then a controlled handoff to the independent blooms.
        brightness*=1.48*(1.+.45*(1.-smoothstep(.08,.52,age)));
        dim=1.-smoothstep(.67,1.,life);
      }else{
        dye=mix(pigment,accent,layer>1.5?.68:.24);
        // Two broad, independently offset glints per bouquet. Avoid a
        // strobing screen-wide pulse; keep their petals visible between peaks.
        float shift=seed*.16;
        float first=smoothstep(.06,.21,age-shift)*(1.-smoothstep(.24,.57,age-shift));
        float second=smoothstep(.69,.92,age-shift)*(1.-smoothstep(1.02,1.37,age-shift));
        sparkle=.92+1.27*first+.92*second;
        brightness*=layer>1.5?2.85:1.62;
      }
    }
    if(style==FX_goldwillow)brightness*=.69+.40*grain.x;
    if(style==FX_silverrain){
      // Asynchronous irregular glints rather than synchronized flashes.
      float glint=smoothstep(.60,.94,.52+.48*sin(seed*91.+age*(16.+grain.x*17.)));
      sparkle=(.56+1.95*glint)*(.75+.45*grain.y);
    }
    sparkle=mix(sparkle,.83,softLight);
    if((style==FX_mille||style==FX_cross)&&fuel.y<.5)brightness*=2.;
    if(style==FX_shifting)dye=mix(pigment,accent,smoothstep(.18+grain.x*.3,.47+grain.x*.3,life));
    if(style==FX_mille&&fuel.y>.5)dye=mix(pigment,accent,step(.5,fract(fuel.y*31.)));
    if(style!=FX_chrysanthemum||customTint){
      warm=mix(dye,vec3(1.),.055+.32*fuel.z);
      ember=dye;
      if(style==FX_goldwillow)warm=mix(dye,vec3(1.),.10+.18*fuel.z);
      if(style==FX_silverrain)warm=mix(dye,vec3(1.),.29+.30*fuel.z);
    }
    if(index<.5){
      head=1.;
      a=trajectory(age);b=trajectory(max(0.,age-.013));
      width=mix(2.4,4.35,grain.z)*(.62+.38*dim);
      if(style==FX_peony||style==FX_ring||style==FX_saturn||style==FX_heart||style==FX_cross||style==FX_bees)width*=1.32;
      if(digit)width*=.79;
      if(style==FX_goldwillow)width*=.76+.18*grain.x;
      if(style==FX_silverrain)width*=.68+.36*grain.y;
      if(style==FX_jellyrise)width*=layer>1.5?1.19:layer>.5?.77:.62;
      if(style==FX_supernova)width*=layer>.5?.91:1.28;
      if(style==FX_goldcluster)width*=layer>1.5?1.28:layer>.5?1.25:1.36;
      flux=mix(warm,ember,smoothstep(.55,1.,life))*brightness*dim*sparkle*4.3;
      if(style==FX_goldwillow)flux*=.86;
      if(style==FX_silverrain)flux*=.8;
      if(style==FX_doublepeony){width*=1.12;flux*=layer>.5?1.42:1.24;}
      // A short incandescent core cools into individually fading embers.
      float hot=(1.-smoothstep(.03,.38,age))*(1.-softLight);
      flux=mix(flux,vec3(max(flux.r,max(flux.g,flux.b))),hot*.37);
      flux*=1.-smoothstep(.52,.94,life)*grain.x*.34;
    }else if(index<25.){
      float tail=layer<.5?.54+grain.y*.57:.15+grain.y*.28;
      tail=style==FX_chrysanthemum?tail*tailLength:tailLength*(.74+.31*grain.y);
      if(digit)tail=min(.08,tail);
      float tailSteps=style==FX_peony||style==FX_ring||style==FX_saturn||style==FX_heart||style==FX_mille||digit?5.:24.;
      if(style==FX_goldwillow)tailSteps=14.;
      if(style==FX_doublepeony)tailSteps=6.;
      if(style==FX_silverrain)tailSteps=12.;
      if(style==FX_jellyrise){
        tail*=layer>1.5?.62:1.;
        tailSteps=8.;
      }
      if(style==FX_supernova){
        if(layer>.5){tail=min(.054,tail*.055);tailSteps=1.;}
        else tailSteps=9.;
      }
      if(style==FX_goldcluster){
        tail=min(layer>.5?.44:.62,tail*(layer>.5?.92:1.02));
        tailSteps=layer>.5?2.:6.;
      }
      float stepT=tail/tailSteps;
      float off=(index-1.)*stepT;
      if(off>=age||off>=tail)return;
      a=trajectory(age-off);b=trajectory(max(0.,age-off-stepT));
      float f=(off+u*stepT)/tail;
      float t=max(age-off-u*stepT,0.);
      float fall=off*(.42+grain.x*.44);
      a.y-=fall*fall*3.; b.y-=pow((off+stepT)*(.42+grain.x*.44),2.)*3.;
      // Tails are detached matter. Apply identical displacement to the
      // shared endpoints of neighbouring segments to avoid seams.
      a.x+=drift*off*(.68+.67*grain.z);
      b.x+=drift*(off+stepT)*(.68+.67*grain.z);
      width=(1.24+grain.x*1.10)*(1.-f*.61);
      float burn=(1.-smoothstep(.54,1.,t/fuel.x))*pow(1.-min(1.,f),1.32);
      flux=mix(warm,style==FX_chrysanthemum&&!customTint?vec3(1.,.20,.021):dye,min(1.,f*1.5+life*.46))*brightness*burn;
      flux*=.89*(.85+.15*sin(47.*t+seed*50.))*smoothstep(0.,.235,t);
      if(style==FX_willow||style==FX_cascade||style==FX_cross||style==FX_fan||style==FX_brocade)flux*=1.64;
      if(style==FX_cross&&fuel.y>.5)flux*=2.3;
      if(style==FX_goldwillow)flux*=2.35;
      if(style==FX_jellyrise)flux*=1.46;
      if(style==FX_supernova&&layer<.5)flux*=2.15;
      if(style==FX_silverrain)flux*=.89;
      if(style==FX_goldcluster){
        width*=layer>.5?1.55:1.35;
        flux*=layer>.5?2.9:1.76;
      }
      if(layer>.5)flux*=style==FX_goldcluster?.66:.38;
    }else{
      float j=index-25.;
      float r=hash(j*12.76+seed*57.);
      float birth=(j+r)/16.*fuel.x*.89;
      float t=age-birth;
      float death=.37+grain.z*.78;
      if(t<0.||t>death||layer>1.5)return;
      vec3 v=vec3((r-.5)*2.7+drift*(.8+.8*t),.32-t*4.05,(grain.y-.5)*2.7);
      a=trajectory(birth)+v*t;
      b=a-v*.022;
      width=1.39+r*1.59;head=1.;
      flux=vec3(2.03,.78,.13)*(.18+.82*r)*pow(max(0.,1.-t/death),1.8);
      if(style!=FX_chrysanthemum||customTint)flux=flux.r*dye;
      flux*=.75+.25*sin(t*30.+seed*33.);
      if(layer>.5)flux*=.45;
    }
  }
  ${naturalFades}
  if(a.y<.15)return;
  vec2 A=projectPoint(a), B=projectPoint(b);
  vec2 d=normalize(B-A+vec2(.00001,0.));
  float pixels=detail?max(.62,focus/1200.):clamp(focus/1200.,.62,1.6);
  float depth=clamp(centre.z/a.z,.74,1.27);
  float rad=width*pixels*mix(.72,1.,spread)*sqrt(depth);
  flux*=depth*mix(.87,1.04,smoothstep(.26,1.,spread));
  if(detail){
    // Keep a compact hot core and continuous, textured filaments after downsampling.
    rad*=head>.5?.82:.95;
    flux*=head>.5?1.35:1.32+.20*sin(seed*81.+age*24.-index*1.7);
  }
  vec2 xy=mix(A,B,u)+rad*(position.y*vec2(-d.y,d.x)+d*(u-.5)*(head>.5?2.:.08));
  local=vec2((u-.5)*2.,position.y);
  if(fuel.w>=0.)flux*=mix(.14,1.,smoothstep(0.,.33,age));
  if(mirror<0.)flux*=.78;
  flux*=smoothstep(.12,2.4,a.y)*exposure;
  if(particleFeather>0.)flux*=clamp((particleCutoff+particleFeather-particleRank)/particleFeather,0.,1.);
  gl_Position=vec4(xy*2./size-1.,0.,1.);
}
`

const fragment=`
varying vec2 local;
varying vec3 flux;
varying float head;
void main(){
 float r=local.y*local.y+head*local.x*local.x;
 gl_FragColor=vec4(flux*(exp(-r*9.)+.079*exp(-r*2.8)),1.);
}
`

function swarm(stars,segments,uniforms,parts){
  const geom=new T.InstancedBufferGeometry()
  const points=[],side=[],indices=[]
  for(const m of [1,-1])for(let index=0;index<segments;index++){
    const part=parts?.[index]??index
    const start=side.length
    indices.push(start,start+1,start+2,start,start+2,start+3)
    for(const [x,y] of [[0,-1],[1,-1],[1,1],[0,1]]){
      points.push(x,y,part);side.push(m)
    }
  }
  geom.setIndex(indices)
  geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geom.setAttribute('mirror',new T.Float32BufferAttribute(side,1))
  for(const key of ['velocity','fuel','grain']){
    geom.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(stars.flatMap(s=>s[key])),4))
  }
  geom.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(stars.flatMap(s=>s.origin??[s.offset??0,0,0])),3))
  geom.setAttribute('particleRank',new T.InstancedBufferAttribute(new Float32Array(stars.length),1))
  geom.instanceCount=stars.length
  const mat=new T.ShaderMaterial({
    uniforms, vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending
  })
  const mesh=new T.Mesh(geom,mat)
  mesh.frustumCulled=false
  return mesh
}

const naturalParts={
  goldwillow:[...Array.from({length:15},(_,i)=>i),25,29,33,37],
  doublepeony:[...Array.from({length:7},(_,i)=>i),25,30,35],
  silverrain:[...Array.from({length:13},(_,i)=>i),25,29,33,37],
  jellyrise:[0,1,2,3,4,5,6,7,8,25,30,35],
  supernova:[0,1,2,3,4,5,6,7,8,9,25,30,35],
  goldcluster:[0,1,2,3,4,5,6]
}

export function fireworks(uniforms,profile){
  const parts=naturalParts[profile.shape]
  const stars=profile.generate()
  if(profile.shape==='jellyrise'){
    // Only the stems and the central sparks have long trails. The 32 lights
    // in each dome need a point and three embers, in both projections.
    const crown=[0,25,30,35]
    return {flower:swarm(stars.filter(s=>s.fuel[3]!==1),parts.length,uniforms,parts),comet:null,
      secondary:swarm(stars.filter(s=>s.fuel[3]===1),crown.length,uniforms,crown)}
  }
  if(profile.low)return {flower:swarm(stars,parts?.length??41,uniforms,parts),comet:null}
  const rand=random(SHOW.seed+5), comet=[]
  for(let i=0;i<950;i++){
    const start=(i+rand())/950*(SHOW.burst-SHOW.lift)
    comet.push({velocity:[(rand()-.47)*2.1,rand()*3-1,rand()-.5,0],
      fuel:[start+SHOW.lift-SHOW.burst,0,0,-1],grain:[rand(),rand(),.24+.75*rand(),rand()]})
  }
  comet.push({velocity:[0,0,0,0],fuel:[0,0,0,-2],grain:[0,0,0,0]})
  // The fine points need only a head and one short trail segment. Keep the
  // longer carrier geometry off those 1,536 instances.
  const secondary=profile.shape==='supernova'||profile.shape==='goldcluster'
    ?swarm(stars.filter(s=>s.origin),profile.shape==='goldcluster'?3:2,uniforms):null
  const primary=secondary?stars.filter(s=>!s.origin):stars
  const count=parts?.length??((profile.digit!==undefined||['peony','ring','saturn','heart','mille'].includes(profile.shape))?6:41)
  return {flower:swarm(primary,count,uniforms,parts),comet:swarm(comet,1,uniforms),secondary}
}


