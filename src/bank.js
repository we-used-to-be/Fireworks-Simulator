import * as T from 'three'
import {random} from './show.js'

// Bake high-resolution coverage and a rim-light mask for the foreground reed bed.
export function bank(){
  const rand=random(22862)
  const canvas=document.createElement('canvas')
  canvas.width=2880;canvas.height=660
  const c=canvas.getContext('2d')
  c.scale(1.5,1.5)
  c.lineCap='round'
  function leaf(x,y,dx,dy,w,bend,lit) {
    const g=c.createLinearGradient(x,y,x+dx,y+dy)
    g.addColorStop(0,'rgb(8,6,6)')
    g.addColorStop(.55,'rgb('+lit+',70,30)')
    g.addColorStop(1,'rgb(54,140,36)')
    c.beginPath();c.moveTo(x,y)
    const cx=x+dx*.44,cy=y+dy*.73-bend
    c.quadraticCurveTo(cx-w,cy,x+dx,y+dy)
    c.quadraticCurveTo(cx+w,cy+w*.5,x,y)
    c.fillStyle=g;c.fill()
    c.strokeStyle='rgba(195,210,70,.52)';c.lineWidth=.55;c.stroke()
  }
  function reed(x,h,drift,feather){
    const curve=rand()*18
    const stem=t=>[x+drift*t*t+curve*t,454-h*t]
    c.lineWidth=.85+rand()*2
    c.strokeStyle='rgb(58,69,18)'
    c.beginPath();c.moveTo(x,454);c.quadraticCurveTo(x+curve*.5,454-h*.5,...stem(1));c.stroke()
    for(let j=0;j<5;j++){
      const t=.05+rand()*.51
      const [sx,sy]=stem(t),sign=(j%2?1:-1)
      leaf(sx,sy,sign*h*(.08+rand()*.42)+drift*.36,-h*(.05+rand()*.36),1.5+rand()*4,h*rand()*.21,35+rand()*50)
    }
    if(!feather)return
    const [px,py]=stem(1)
    c.save();c.translate(px,py);c.rotate(Math.atan((2*drift+curve)/h))
    for(let j=0;j<105;j++){
      const t=rand(),d=Math.sin(t*2.85)*rand()*13
      c.beginPath();c.moveTo(0,58*t)
      c.quadraticCurveTo(d*.44,58*t-11,(j%2?1:-1)*d,58*t-6-rand()*18)
      c.strokeStyle='rgba('+(64+rand()*140)+',178,74,.5)';c.lineWidth=.55+rand()*.85;c.stroke()
    }
    c.restore()
  }
  for(let side=0;side<2;side++){
    c.save()
    if(side){c.translate(1920,0);c.scale(-1,1)}
    for(let i=0;i<88;i++){
      const x=rand()**1.45*375-55
      const h=(1-x/410)*(80+rand()*(side?228:174))
      reed(x,h,(rand()-.38)*124,false)
    }
    for(let [x,h,b] of (side?[[32,387,47],[50,335,96],[111,277,65],[185,241,55],[240,182,63]]:[[35,310,64],[139,257,-34],[215,194,39],[256,171,80]]))reed(x,h,b,true)
    c.restore()
  }
  const t=new T.CanvasTexture(canvas)
  return t
}

export function noiseMap(){
  const rand=random(517), pixels=new Uint8Array(256*256*4)
  for(let i=0;i<pixels.length;i++)pixels[i]=rand()*255
  const tex=new T.DataTexture(pixels,256,256)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
