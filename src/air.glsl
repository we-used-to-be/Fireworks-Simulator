// The horizontal bloom buffer is free after the fourth blur pass. Reuse it
// for incident light (RGB) and optical depth (A) at half resolution. Sum
// before compositing so every burst lights every plume, in either order.
varying vec2 uv0;
uniform sampler2D noiseTex;
uniform vec2 size;
uniform float waterLine,focus,eye;
uniform bool liRiver;
uniform int surface,count;
uniform vec4 emitters[MAX_LIVE],smoke[MAX_LIVE],weather[MAX_LIVE];
uniform vec3 colors[MAX_LIVE];
uniform float sizes[MAX_LIVE],emitterFade[MAX_LIVE];
float sq(float x){return x*x;}
vec2 noise(vec2 p){return texture2D(noiseTex,p/256.).rg;}
float billow(vec2 p,float age){
  // Two flow scales and lighter shredded edges. The field is evaluated
  // in the expanding, moving frame of the plume, including during a seek.
  vec2 warp=noise(p*.51+vec2(.07,-.12)*age)-.5;
  vec2 q=p+warp*1.52;
  vec2 coarse=noise(q+vec2(.0,-.11)*age);
  vec2 fine=noise(q*2.53+warp*.94);
  float v=.46*coarse.x+.29*fine.y+.17*noise(q*6.8).x+.08*noise(q*13.7).y;
  return smoothstep(.23,.79,v);
}
void main(){
  vec2 delta=(uv0-vec2(.5,waterLine))*vec2(size.x/size.y,1.);
  float focal=focus/size.y;
  float depth=max(0.,-delta.y)/waterLine;
  vec3 scatter=vec3(0.);
  float tau=0.;
  for(int i=0;i<MAX_LIVE;i++){
    if(i>=count)break;
    vec3 centre=emitters[i].xyz;
    float sec=emitters[i].w;
    float projection=focal/centre.z;
    vec2 axis=vec2(centre.x,centre.y-eye)*projection;
    vec2 pos=delta-axis;
    float spread=sizes[i];
    vec4 flow=weather[i]; // mean wind, variation, diffuse light, flash
    vec3 lamp=colors[i]*flow.z;
    if(depth>0.&&surface!=6){
      scatter+=lamp*exp(-sq(pos.x/(.062+depth*.116)));
      continue;
    }
    float r2=dot(pos,pos);
    float beam=exp(-sq(pos.x/.27));
    float hills=1.-smoothstep(.023,surface==1?.31:surface==4?.35:.185,delta.y);
    if(surface==2||surface==3)hills*=.36;
    if(surface==6)hills=.45*exp(-sq(delta.y/.21));
    // Diffuse light on the hills and in the air, plus the short hot core.
    scatter+=lamp*(.32*beam*hills+.11*exp(-r2*12.)+.17*exp(-r2*79.));
    if(flow.w>0.)scatter+=colors[i]*flow.w*exp(-r2*2800.);

    vec4 plume=smoke[i]; // turbulence seed, stretch, shear, lifetime
    vec2 seed=plume.x*vec2(1.,.73);
    if(centre.y>3.&&sec<1.65&&abs(pos.x)<.09&&delta.y>0.){
      float along=(delta.y/projection+eye)/centre.y;
      if(along<1.){
        float f=(1.78-sqrt(max(0.,3.1684-3.12*along)))/1.56;
        float age=sec+3.07*(1.-f);
        float x=liRiver?mix(.22*centre.x,centre.x,f):centre.x-5.*(1.-f);
        x+=f*(1.-f)*(.52*sin(f*11.)+flow.y*4.);
        float dx=delta.x-(x+max(0.,age)*1.67*flow.x)*focal/(centre.z+2.-2.*f);
        if(age>.08&&abs(dx)<.072){
          vec2 swirl=noise(seed+vec2(dx*36.,delta.y*51.-sec*.18))-.5;
          float width=.0021+.005*age*plume.y;
          float ribbon=exp(-sq(dx/width+swirl.x*2.4));
          tau+=emitterFade[i]*ribbon*smoothstep(.08,.54,age)*(1.-smoothstep(.64,3.1,age))
            *(1.-smoothstep(.0,1.65,sec))*.15*(.83+swirl.y);
        }
      }
    }
    if(sec<=1.05||sec>=plume.w)continue;
    // The shell leaves a hollow, fraying cloud, not a uniform grey disc.
    vec2 p=pos-vec2(2.32*flow.x,1.16*plume.y)*projection*sec;
    p.x=(p.x-plume.z*p.y*.76)/plume.y;
    p.y*=sqrt(plume.y);
    float reach=(6.+23.*(1.-exp(-sec*1.1))+1.52*sec)*projection*spread*.85;
    vec2 q=p/max(.001,reach);
    float r=length(q);
    if(r>1.62)continue;
    vec2 curl=noise(q*1.8+seed+vec2(.03,-.08)*sec)-.5;
    float rim=r+.53*curl.x;
    float edge=(1.-smoothstep(.62,1.34,rim))*(.42+.58*smoothstep(.08,.53,rim));
    float textureDensity=billow(seed+q*3.85+curl*.66,sec);
    float fade=smoothstep(1.05,1.92,sec)*(1.-smoothstep(.41,1.,sec/plume.w));
    tau+=emitterFade[i]*edge*textureDensity*fade*.72;
  }
  gl_FragColor=vec4(scatter,tau);
}
