varying vec2 uv0;
uniform sampler2D ridge,noiseTex,plants,fire,nearHalo,farHalo;
uniform float waterLine,clockTime,focus,eye,waves,mirrorScale;
uniform float horizonUV,moonU,waveScale,wind,plateFocus;
uniform bool living,liRiver,liColor;
uniform int surface;
uniform vec2 size;
uniform sampler2D air;
uniform vec3 lamp;
uniform float travel;
uniform bool activeFire,detail;
float rand(vec2 p){return texture2D(noiseTex,p/256.).x;}
float fog(vec2 p){
  return .50*rand(p)+.28*rand(p*2.17)+.15*rand(p*5.13)+.07*rand(p*12.1);
}
// Evaluate distant features in shore coordinates for both direct and mirrored rays.
float square(float x){return x*x;}
float pointLight(vec2 d,float width){
  float r=dot(d,d)/(width*width);
  return exp(-r)+.12*exp(-r*.064);
}
vec3 shoreLife(vec3 c,vec2 d){
  // Salt flats keep a dark horizon even with environmental motion disabled.
  if(!living&&surface!=2)return c;
  float t=clockTime,x=d.x,y=d.y;
  if(surface==1){
    if(y>.155){
      float cloud=fog(vec2(x*5.-travel*.033,y*32.));
      c+=vec3(.053,.068,.085)*smoothstep(.48,.83,cloud)*smoothstep(.16,.3,y);
    }else if(y<.045){
      // Small passing headlights just above the far shore.
      float road=.012+.002*sin(34.*x);
      float car=mod(.028*t+.21,1.56)-.78;
      vec2 p=vec2(x-car,y-road);
      c+=vec3(1.,.76,.39)*(.79*pointLight(p,.0017)+.63*pointLight(p-vec2(.006,0.),.0016));
    }
  }else if(surface==2){
    float dusk=living?.91-.09*cos(t*.036):.94;
    c=mix(c,c*vec3(.16,.33,.58)+vec3(.008,.012,.026),dusk);
    if(living&&y>.025){
      vec2 p=d*145.,cell=floor(p);
      float seed=rand(cell);
      float star=pointLight(fract(p)-.5,.114)*step(.963,seed);
      c+=vec3(.66,.78,.99)*star*dusk*(.6+.32*sin(t*1.37+60.*seed))*smoothstep(.025,.087,y);
    }
  }else if(surface==3&&y>.08){
    float band=.28+.041*sin(x*5.+t*.116)+.025*sin(x*13.-t*.08);
    float h=y-band;
    float filament=rand(vec2(x*138.+t*.33-y*26.,t*.19));
    float curtain=smoothstep(-.033,.016,h)*exp(-max(h,0.)*12.)*(.47+.53*filament);
    c+=vec3(.013,.117,.091)*curtain*(.53+.37*sin(.19*t+x*4.));
    float age=mod(t+3.,19.);
    if(age<1.45){
      float side=mod(floor((t+3.)/19.),2.)<1.?1.:-1.;
      vec2 p=vec2(x*side,y)-vec2(.23-.39*age,.59-.21*age);
      float trail=exp(-square((p.y-p.x*.5385)/.00135))*exp(-max(p.x,0.)*17.)*step(0.,p.x);
      c+=vec3(.63,.82,1.)*(trail+.97*pointLight(p,.0025))*sin(age*2.166);
    }
  }
  if(living&&surface!=2&&surface!=6){
    // Thin high clouds are seen on both rays. The bright moon loses a
    // little contrast behind them. Keep the lower ridges clear.
    float sky=smoothstep(surface==1?.26:.14,.36,y);
    if(sky>0.){
      vec2 flow=vec2(x*4.6-travel*.029,(y+.038*x)*21.);
      float veil=smoothstep(.48,.82,fog(flow+vec2(72.,31.)))*sky;
      c=mix(c,vec3(.23,.305,.40),veil*.19);
      c+=veil*lamp*.048;
    }
    if(y<.14&&surface!=4){
      float valley=exp(-square((y-.038)/.037))*smoothstep(.0,.021,y);
      float haze=smoothstep(.3,.75,fog(vec2(x*9.-travel*.066,y*64.)));
      c+=valley*haze*(vec3(.013,.023,.035)+.051*lamp);
    }
    if(surface==0||surface==5){
      float age=mod(t+26.,47.);
      if(age<1.18&&y>.25){
        float k=floor((t+26.)/47.);
        vec2 p=vec2(x*(mod(k,2.)<1.?1.:-1.),y)-vec2(.15+.26*sin(k*18.)-.33*age,.61-.19*age);
        float line=exp(-square((p.y-.576*p.x)/max(.00072,.68/size.y)))*exp(-max(p.x,0.)*22.)*step(0.,p.x);
        c+=vec3(.39,.51,.68)*sin(age*2.662)*(line*.62+pointLight(p,.0019));
      }
    }
  }
  return c;
}
float plateCenter(float crop){
  if(plateFocus==.5)return .5;
  float halfWidth=.5*size.x/size.y*crop*.5625;
  return clamp(plateFocus,halfWidth,1.-halfWidth);
}
// Cross sections traced along the bend, in source pixels from the upper left.
// The far waterline and the launch line are at different depths in this view.
float channel(vec2 st){
  vec2 p=vec2(st.x,1.-st.y)*vec2(1672.,941.);
  if(p.y<635.)return 0.;
  vec2 banks=vec2(851.,869.);
  banks=mix(banks,vec2(863.,966.),clamp((p.y-635.)/23.,0.,1.));
  banks=mix(banks,vec2(849.,959.),clamp((p.y-658.)/15.,0.,1.));
  banks=mix(banks,vec2(632.,1071.),clamp((p.y-673.)/32.,0.,1.));
  banks=mix(banks,vec2(467.,1310.),clamp((p.y-705.)/45.,0.,1.));
  banks=mix(banks,vec2(495.,1320.),clamp((p.y-750.)/12.,0.,1.));
  banks=mix(banks,vec2(355.,1460.),clamp((p.y-762.)/35.,0.,1.));
  banks=mix(banks,vec2(197.,1672.),clamp((p.y-797.)/44.,0.,1.));
  banks=mix(banks,vec2(-60.,1850.),clamp((p.y-841.)/94.,0.,1.));
  return smoothstep(0.,18.,min(p.x-banks.x,banks.y-p.x));
}
vec3 riverView(vec2 st,float water,out vec2 offset,out float glimmer){
  float depth=clamp((.33-st.y)/.33,0.,1.);
  offset=vec2(0.);
  glimmer=0.;
  if(water>0.){
    // The current runs along the river towards the camera. Compress the
    // ripples upstream and leave the banks fixed.
    float t=clockTime;
    vec2 q=vec2((st.x-.52)*65.,88.)/(depth+.44);
    vec2 slope=textureLod(noiseTex,(q+vec2(.4,-1.9)*t)/256.,0.).rg-.5;
    slope+=.48*(textureLod(noiseTex,(q*vec2(2.3,2.8)+vec2(-.7,-2.3)*t)/256.,0.).ba-.5);
    offset=slope*vec2(.012,.061)*water*waves*waveScale*depth*(.38+.62*wind);
    glimmer=smoothstep(.14,.58,slope.y+.42*slope.x)*water*waves;
  }
  vec3 c=texture2D(ridge,st+offset*.12,-.45).rgb;
  if(water==0.){
    vec3 edge=c-textureLod(ridge,st,1.5).rgb;
    c+=clamp(edge*(detail?.54:.38),-.019,.025);
    float layer=st.y-.36-.29*abs(st.x-.52);
    float mist=fog(st*vec2(16.,63.)-vec2(.044,.009)*(living?clockTime:0.));
    c+=vec3(.04,.05,.068)*mist*exp(-square(layer/.033))*smoothstep(.095,.21,c.g);
  }
  return c*.88+vec3(.044,.061,.084)*glimmer*depth;
}
vec3 landscape(vec2 delta, float crop,bool direct){
  // Each plate is calibrated against its own distant shoreline.
  vec2 st=vec2(plateCenter(crop)+delta.x*crop*.5625,horizonUV+max(0.,delta.y)*crop);
  if(surface==6&&direct)st.y=delta.y+waterLine;
  st=clamp(st,.001,.999);
  // Recover local contrast on the plate, avoiding extra sharpening on moving water.
  vec3 c=texture2D(ridge,st,detail?-.65:0.).rgb;
  if(detail&&direct){
    vec2 px=1./vec2(textureSize(ridge,0));
    vec3 surround=.25*(textureLod(ridge,st+vec2(px.x,0.),0.).rgb+
      textureLod(ridge,st-vec2(px.x,0.),0.).rgb+textureLod(ridge,st+vec2(0.,px.y),0.).rgb+
      textureLod(ridge,st-vec2(0.,px.y),0.).rgb);
    vec3 edge=(c-surround)*.84+(c-textureLod(ridge,st,1.65).rgb)*.32;
    c=clamp(c+clamp(edge,-.035,.045),0.,1.);
  }
  if(liColor)c*=vec3(1.24,.94,1.22);
  return c;
}
vec3 energy(vec2 p){
  return texture2D(fire,p).rgb+texture2D(nearHalo,p).rgb*(detail?.46:.65)+texture2D(farHalo,p).rgb*(detail?.32:.46);
}
void main(){
  vec2 uv=uv0;
  float aspect=size.x/size.y;
  vec2 delta=(uv-vec2(.5,waterLine))*vec2(aspect,1.);
  float focal=focus/size.y;
  float crop=min(1.205,1.765/aspect);
  if(surface!=0)crop=min((1.-horizonUV)/(.999-waterLine),1.765/aspect);
  float height=max(0.,-delta.y);
  float depth=height/waterLine;
  vec3 base;
  vec2 riverOffset=vec2(0.);
  float riverWater=0.,riverGlint=0.;
  float mask=1.;
  float shoreScatter=0.;
  if(liRiver){
    float width=min(1.,aspect*.5625);
    vec2 st=vec2(.5+(uv.x-.5)*width+.025*(1.-width),uv.y);
    // Maintain a round moon on ultrawide screens without cropping the banks.
    st.y+=(.835-uv.y)*(1.-width/(aspect*.5625))*(1.-smoothstep(.035,.15,abs(uv.y-.835)));
    riverWater=channel(st);
    base=riverView(st,riverWater,riverOffset,riverGlint);
    float side=abs(st.x-.5);
    float skyline=min(.55-1.65*side*side,3.3*(.49-side));
    float sky=smoothstep(.0,.03,st.y-(1.-skyline));
    mask=max(sky,max(riverWater,1.-smoothstep(.17,.225,side)));
  }else{
    // The ordinary water branch constructs its own mirrored plate below.
    // Do not fetch/sharpen a direct-view texel that is subsequently discarded.
    // Keep a two-pixel guard band so implicit texture derivatives remain
    // defined for screen-space quads straddling the shoreline.
    base=(height<=2./size.y||surface==6)?landscape(delta,crop,true):vec3(0.);
    if(height==0.)base=shoreLife(base,delta);
  }
  if(surface==4&&!liRiver){
    if(height==0.){
      float bank=smoothstep(.19,.49,abs(uv.x-.5));
      mask=1.-bank*(1.-smoothstep(.074,.21,base.g))*(1.-smoothstep(.24,.43,delta.y));
    }
    // The same thin atmospheric band is observed above and in the water.
    // Previously the lower half was calculated here then entirely discarded.
    float mist=fog(vec2(delta.x*8.-travel*.055,abs(delta.y)*45.+travel*.022));
    shoreScatter=mist*exp(-square((abs(delta.y)-.068)/.062));
    if(height==0.)base+=vec3(.067,.108,.12)*shoreScatter;
  }
  vec3 light=vec3(0.);
  vec3 paths=vec3(0.);
  if(activeFire){
    // Sample on the correct side of the horizon. Density never bleeds
    // through the waterline, even with an odd-sized drawing buffer.
    float border=1.5/size.y;
    vec2 at=vec2(uv.x,height>0.&&surface!=6?min(uv.y,waterLine-border):max(uv.y,waterLine+border));
    vec4 field=texture2D(air,at);
    if(height>0.&&surface!=6)paths=field.rgb;
    else{
      light=energy(uv);
      if(surface==6)light*=smoothstep(.015,.09,delta.y);
      float hills=1.-smoothstep(.03,.22,delta.y);
      vec3 bounce=mix(vec3(1.),clamp(sqrt(max(vec3(.0),base))*2.75,.35,1.43),hills);
      if(liRiver)bounce*=mix(.22,.82,mask)*(1.-smoothstep(.27,.6,base.g));
      vec3 room=max(vec3(.001),1.-base);
      base+=room*(1.-exp(-field.rgb*bounce/room));
      float opacity=1.-exp(-min(field.a,2.3));
      // Tint old wisps from all new light, allowing the hotter star cores
      // to shine through. Densest smoke diffuses instead of clipping.
      vec3 scattered=vec3(.195,.234,.299)+.56*(1.-exp(-field.rgb*6.6));
      base=mix(base,scattered,opacity);
      light*=1.-opacity*.32;
    }
  }
  if(liRiver&&height>0.){
    // The oblique shoreline cuts both the broad glow and individual sparks.
    base+=riverWater*paths*(.065+.32*riverGlint);
    if(activeFire){
      vec2 p=uv+vec2(riverOffset.x/aspect,-riverOffset.y);
      p.y=clamp(waterLine+(p.y-waterLine)*(.3+.65*depth),.001,waterLine-.0004);
      light=energy(p)*riverWater*(.47-.27*depth+.26*riverGlint);
    }
  }else if(height>0.&&surface!=6){
    // Project two travelling wave trains into a grazing eye-level view.
    float z=1./(.058+depth);
    vec2 q=vec2(delta.x*z*10.,z*82.);
    float t=clockTime;
    if(surface==4)q.x-=t*(.74+1.6*depth);
    if(surface==3)q*=vec2(.73,1.12);
    // At grazing angles the old fixed-frequency bands were below a pixel.
    // Keep coherent long waves there; gradually admit fine capillary ripples
    // only as the projected texel footprint gets smaller (no extra pass).
    float footprint=82.*z*z/max(1.,size.y*waterLine);
    float broadMix=smoothstep(.8,8.,footprint);
    vec2 slope=texture2D(noiseTex,(q*mix(vec2(1.),vec2(.34,.19),broadMix)
      +vec2(.67*t,-1.43*t)*mix(1.,.46,broadMix))/256.).rg-.5;
    slope+=.55/(1.+.17*footprint)*(texture2D(noiseTex,(q*vec2(2.9,2.24)
      +vec2(-.65*t,1.04*t))/256.).gb-.5);
    slope+=.19/(1.+.42*footprint)*(texture2D(noiseTex,(q*vec2(6.1,4.2)
      +vec2(.36*t,-.76*t))/256.).ba-.5);
    if(detail)slope+=.105/(1.+.76*footprint)*(texture2D(noiseTex,(q*vec2(12.7,7.6)
      +vec2(-.53*t,.88*t))/256.).ar-.5);
    float front=waterLine*depth;
    float strength=smoothstep(.0,.115,depth)*(.18+.86*depth)*waves*waveScale*(.38+.62*wind);
    vec2 offset=slope*vec2(.026,.116)*strength;
    if(surface==0&&living&&waves>0.){
      float age=mod(clockTime+1.,13.);
      if(age<4.){
        vec2 p=vec2(delta.x-.36*sin(floor((clockTime+1.)/13.)*9.+2.),(height-.167)*3.6);
        float r=length(p)-age*.044;
        offset+=waves*vec2(p.x*.05,.01)*sin(r*390.)*exp(-square(r/.022))*
          smoothstep(0.,.5,age)*(1.-smoothstep(.6,4.,age));
      }
    }
    vec2 sampleDir=vec2(delta.x+offset.x,max(0.,front+offset.y));
    vec3 env=landscape(sampleDir,crop,false);
    vec3 reflected=mix(env,landscape(sampleDir+vec2(.001,.008*strength),crop,false),.32);
    reflected=shoreLife(reflected,sampleDir);
    if(surface==4)reflected+=vec3(.067,.108,.12)*shoreScatter*(1.-.35*depth);
    float ripple=slope.y*strength;
    // Fresnel dielectric response (water IOR approximately 1.33). The
    // reflection is strong at the grazing shoreline and weaker close to us.
    // This artistic bounded mix preserves the source plate's night exposure.
    float rayCos=height*inversesqrt(focal*focal+dot(delta,delta));
    float edge=1.-rayCos;
    float fresnel=.0204+.9796*square(square(edge))*edge;
    vec3 reflectTint=mix(vec3(.83,.90,.97),vec3(.98,.99,1.),fresnel*.75);
    float absorption=.10+.64*(1.-fresnel);
    base=mix(reflected*reflectTint,vec3(.018,.033,.054),absorption)
      +vec3(.007,.012,.019)+ripple*vec3(.041,.070,.097);
    // The shallow salt flat is intentionally almost a perfect mirror.
    if(surface==2)base=reflected*(.97-.12*depth);
    if(surface==3)base*=vec3(.82,1.1,1.05);
    if(surface==4)base=mix(base,reflected*(liColor?vec3(.83,.88,.98):vec3(.63,.93,.84)),.55);
    // At the grazing rim a natural lake should meet its mirrored shore
    // without the abrupt water tint band. The transition is local (<2% of frame).
    if(surface!=2&&surface!=3){
      // Clear lake haze loses a little energy on the return path; alpine
      // plates already contain a well-calibrated dark rim.
      vec3 rim=reflected*(surface==1?.92:1.);
      base=mix(rim,base,smoothstep(0.,.055,depth));
    }
    // Moon caustic glints remain visible where the far end of the mirror is cropped.
    float moonX=(moonU-plateCenter(crop))/(.5625*crop);
    float glint=exp(-square((delta.x-moonX+offset.x)/(.011+.06*depth)));
    float glimmer=smoothstep(.17,.60,abs(slope.x*.91+slope.y*.33))*waves;
    if(moonU>=0.)base+=vec3(1.,.87,.7)*glint*(.036+.54*glimmer)*smoothstep(.0,.12,depth);

    // A glassy salt flat reflects sharp petal cores rather than a second
    // exaggerated diffuse halo. Rougher lakes still receive broad glints.
    float roughness=clamp(waves*waveScale*(.38+.62*wind),0.,1.5);
    base+=paths*(.092+.64*glimmer*(surface==2?mix(.22,1.,smoothstep(.03,.6,roughness)):1.));
    if(activeFire){
      // Reflect the illuminated smoke in the same travelling waves as the
      // distant sky. Limit it to wisps visible in the water's field of view.
      vec4 haze=texture2D(air,vec2(uv.x+offset.x/aspect,waterLine+sampleDir.y));
      base+=haze.rgb*(.022+.22*(1.-exp(-haze.a)))*(1.-.56*depth);
      vec2 p=uv+vec2(offset.x/aspect,-offset.y);
      p.y=clamp(waterLine+(p.y-waterLine)*mirrorScale,.001,waterLine-.0004);
      vec2 blur=vec2((1.5+depth*2.6)/size.x,0.)*roughness;
      vec3 core=texture2D(fire,p).rgb;
      if(roughness>.08)core=core*.65+.18*(texture2D(fire,p+blur).rgb+texture2D(fire,p-blur).rgb);
      // Near/far halos are half/eighth resolution already: sample each once,
      // not once per high-frequency core tap.
      float farGain=(detail?.32:.46)+mix(.10,.49,smoothstep(.03,.85,roughness));
      light=core+texture2D(nearHalo,p).rgb*(detail?.46:.65)
        +texture2D(farHalo,p).rgb*farGain;
      light*=surface==2?.99:max(.15,.82-.31*depth+.43*ripple);
    }
  }
  if(height==0.)light*=mask;
  // Exponential shoulder preserves colour in the star cores.
  vec3 color=base+(1.-base)*(1.-exp(-max(light,vec3(0.))*1.12));
  if(surface==0&&uv.y<.41){
    float x=uv.x;
    float bend=sin(travel*.67+uv.x*6.)+.42*sin(travel*1.32+uv.x*31.);
    bend*=living?wind:0.;
    vec2 blade=vec2(x+bend*uv.y*uv.y*.019,uv.y/.4074);
    vec4 grass=texture2D(plants,blade);
    vec3 silhouette=vec3(.009,.021,.035)+grass.r*vec3(.045,.091,.116);
    float edge=mix(.73,1.,grass.g);
    silhouette+=lamp*(.016+grass.r*.51)*edge;
    color=mix(color,silhouette,grass.a);
    if(living&&abs(x-.5)>.28){
      vec2 field=uv*vec2(28.,12.);
      vec2 cell=floor(field);
      float key=rand(cell);
      vec2 fly=.5+.34*sin(vec2(.49,.71)*clockTime+key*vec2(45.,83.));
      vec2 p=(fract(field)-fly)*vec2(aspect/28.,1./12.);
      float pulse=smoothstep(.21,.98,sin(clockTime*1.17+key*58.));
      color+=vec3(.78,.96,.29)*pointLight(p,.0016)*pulse*step(.61,key)*smoothstep(.28,.43,abs(x-.5));
    }
  }
  float vignette=1.-.29*dot(uv-.5,uv-.5);
  color*=vignette;
  color+=(rand(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(color,1.);
}


