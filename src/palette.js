import {shellProfiles,naturalPreviewAge} from './profiles.js'
const $=id=>document.getElementById(id)

// Small orthographic studies of the same particles used by the renderer.
export function openPalette(reduced){
  const dialog=$('flowers'),grid=$('swatches')
  grid.replaceChildren()
  const current=shellProfiles[$('kind').value]
  const selection=$('chosenShell')
  selection.textContent=current?.name??''
  const chosen=current?.digit!==undefined&&current.id===current.shape?current:shellProfiles.digit2
  const profiles=Object.values(shellProfiles).filter(p=>p.digit===undefined||p.id!==p.shape)
  // Keep the two new effects in the first rows on phones as well as desktop.
  for(const id of ['supernova','jellyrise','goldcluster']){
    const [p]=profiles.splice(profiles.findIndex(p=>p.id===id),1)
    profiles.splice(3,0,p)
  }
  profiles.push(chosen)
  const cards=profiles.map(profile=>{
    const digitCard=profile===chosen
    const button=document.createElement('button'),canvas=document.createElement('canvas')
    if(profile.shape==='jellyrise')button.title='从湖面先后升起 13 朵小烟花'
    if(profile.shape==='supernova')button.title='主爆后 1.34 秒，万千亮点二次绽开'
    if(profile.shape==='goldcluster')button.title='亮金放射尾迹，独立小金菊簇逐次绽放'
    canvas.width=156;canvas.height=120
    canvas.setAttribute('aria-hidden','true')
    const ctx=canvas.getContext('2d')
    let stars=profile.generate()
    const label=document.createElement('span')
    label.textContent=digitCard?'数字烟花':profile.name
    button.append(canvas,label)
    button.setAttribute('aria-pressed',String(profile.id===$('kind').value))
    button.onclick=()=>{
      $('kind').value=profile.id
      $('kind').dispatchEvent(new Event('change'))
      selection.textContent=profile.name
      for(const other of grid.querySelectorAll('button'))other.setAttribute('aria-pressed',String(button===other))
    }
    if(digitCard){
      const group=document.createElement('div'),select=document.createElement('select')
      group.className='digitSwatch';select.setAttribute('aria-label','选择数字')
      select.append(...Array.from({length:10},(_,i)=>new Option(String(i),'digit'+i)))
      select.value=profile.id
      select.onchange=()=>{
        profile=shellProfiles[select.value]
        stars=profile.generate()
        button.click()
      }
      group.append(button,select);grid.append(group)
    }else grid.append(button)
    return time=>{
      const rising=profile.shape==='jellyrise',nova=profile.shape==='supernova',cluster=profile.shape==='goldcluster'
      const natural=rising||nova||cluster||['goldwillow','doublepeony','silverrain'].includes(profile.shape)
      const opacity=cluster?.70:natural?.46:stars.length>350?.44:.78
      const shown=natural?naturalPreviewAge(time,profile.shape):time
      const color='rgb('+profile.tint.map(v=>Math.round(255*Math.sqrt(v))).join(',')+')'
      ctx.clearRect(0,0,156,120)
      ctx.globalCompositeOperation='lighter'
      ctx.strokeStyle=color
      ctx.lineWidth=cluster?1.50:natural?1.05:1.6
      for(const {velocity:[vx,vy,,k],fuel:[life,lag,tone,layer],grain:[spin,,,seed],offset=0,origin} of stars){
        const age=shown-lag
        if(age<=0||age>life)continue
        const pos=t=>{
          const f=(1-Math.exp(-k*t))/k
          let x=(origin?.[0]??offset)+vx*f,y=(origin?.[1]??0)+vy*f
          if(rising){
            const turn=spin*6.283+t*(2.45+spin*1.7)
            const open=Math.max(0,Math.min(1,(t-.12)/.47))
            x=vx*f+open*(origin[0]*Math.cos(turn)-origin[2]*Math.sin(turn)+Math.sin(turn*1.34)*(1.42+.76*t))
            y=vy*f+open*(origin[1]+.27*(origin[0]*Math.sin(turn)+origin[2]*Math.cos(turn)))
          }
          const scale=rising?1.3:nova||cluster?.65:natural?.86:1.15
          const fallScale=profile.shape==='goldwillow'?1.65:profile.shape==='silverrain'?1.43:1
          return [78+scale*x,
            (profile.shape==='cascade'?20:profile.low?108:57)-scale*(y-9.81*fallScale*(t-f)/k)]
        }
        ctx.globalAlpha=Math.min(opacity,(1-age/life)*2)
        if(profile.shape==='saturn'||profile.shape==='heart')
          ctx.strokeStyle=layer===1?(profile.shape==='saturn'?'#ffd584':'#ffbdc3'):color
        if(profile.shape==='shifting')ctx.strokeStyle=age>life*.44?'#68ceff':color
        if(profile.shape==='doublepeony')ctx.strokeStyle=layer===1?'#ffd584':color
        if(profile.shape==='silverrain')ctx.globalAlpha*=.35+.65*Math.pow(.5+.5*Math.sin(seed*91+age*27),5)
        if(rising&&profile.id===profile.shape)ctx.strokeStyle=tone<.38?color:tone>.62?'#ff729a':'#ffc168'
        if(nova){
          ctx.strokeStyle=layer&&profile.id===profile.shape?'#d6edff':color
          ctx.globalAlpha*=layer?.74:1.7
        }
        if(cluster&&layer){
          const shift=seed*.16,t=age-shift
          ctx.globalAlpha*=.82+.18*Math.max(0,1-Math.abs(t-.25)*3,1-Math.abs(t-.99)*3)
          ctx.strokeStyle=profile.id==='goldcluster'?'#ffe6a4':color
        }
        if(!(nova&&layer)&&!(rising&&layer===1)){
          ctx.beginPath()
          ctx.moveTo(...pos(Math.max(0,age-profile.tail*.55)))
          ctx.lineTo(...pos(age))
          ctx.stroke()
        }
        ctx.fillStyle=ctx.strokeStyle
        const [x,y]=pos(age)
        const dot=nova&&layer?1.15:cluster&&layer?1.8:natural?1.35:2
        ctx.fillRect(x,y,dot,dot)
      }
    }
  })
  dialog.show()
  $('paletteScroll').scrollTop=0
  const start=performance.now()
  let timer
  function draw(){
    const age=reduced?1.29:.27+((performance.now()-start)/1000+.65)%1.82
    cards.forEach(paint=>paint(age))
    if(!reduced)timer=setTimeout(draw,85)
  }
  draw()
  dialog.onclose=()=>{
    clearTimeout(timer)
    grid.replaceChildren()
    dialog.onclose=null
  }
  $('done').onclick=()=>dialog.close()
}
