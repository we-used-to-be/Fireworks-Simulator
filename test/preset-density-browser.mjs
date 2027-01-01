// Verify the real built page by applying all seven cards and drawing their
// selected sample times at both normal and low device budgets.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {festivals} from '../src/festivals.js'
import {score} from '../src/director.js'
import {flightTime,lifetime} from '../src/profiles.js'

const dest=resolve(process.argv[2]||'output/preset-density')
await mkdir(dest,{recursive:true})
const refresh=process.argv.includes('--posters')
const posterDir=resolve('assets/previews/shows')
const samples=JSON.parse(process.env.LAKE_SHOW_SAMPLES||'{}')
function choose(p){
 const {rows,period}=score(p.cues)
 // Prefer an actually visible, spatially varied group of blooms, not
 // a timestamp occupied entirely by rising rockets or nearly dead tails.
 const chooseBetween=(from,to)=>{
  let best=from,value=-Infinity
  for(let t=from;t<=to;t+=.15){
   const open=rows.filter(r=>{const age=t-r.at-flightTime(r.kind);return age>=.4&&age<=2.1})
   const live=rows.filter(r=>r.at<=t&&t<r.at+lifetime(r.kind))
   const bands=new Set(open.map(r=>Math.round(r.x*8)+'/'+Math.round(r.y*10)))
   const score=open.length+bands.size*.6+new Set(open.map(r=>r.kind)).size*.65+live.length*.11
   if(score>value){value=score;best=t}
  }
  return +best.toFixed(2)
 }
 return {middle:chooseBetween(period*.22,period*.68),finale:chooseBetween(period-18,period-4),...samples[p.id]}
}

const browser=await chromium.launch({executablePath:process.env.LAKE_CHROME||'/tmp/chromium',
 args:['--no-zygote','--in-process-gpu','--disable-gpu-compositing','--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const report=[],errors=[]
try{
 const page=await browser.newPage({viewport:{width:640,height:400},deviceScaleFactor:1,reducedMotion:'reduce'})
 page.setDefaultTimeout(90000)
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(pathToFileURL(resolve('烟花模拟器.html')).href+'?measure=1')
 await page.waitForFunction(()=>!!window.study)
 await page.context().setOffline(true)
 await page.evaluate(()=>study.render(0))
 for(const cap of [32,18]){
  await page.evaluate(cap=>{const select=document.querySelector('#liveCapacity');select.value=String(cap);select.dispatchEvent(new Event('input'))},cap)
  for(const p of festivals){
   const expected=score(p.cues),at=choose(p)
   await page.keyboard.press('e');await page.waitForSelector('#scoreHub',{state:'visible'})
   await page.locator('[data-key="preset:'+p.id+'"] .showSelect').click()
   await page.locator('#applyShow').click()
   await page.waitForFunction(({scene,period})=>study.scene.place.id===scene&&study.director.period===period,{scene:p.scene,period:expected.period})
   const points=cap===32?Object.entries(at):[['finale',at.finale]]
   if(p.id==='new-year'&&cap===18)for(const [i,r] of expected.rows.filter(r=>r.kind.startsWith('digit')).entries())if(i===0||i===4)points.push([i===0?'2026':'2027',r.at+flightTime(r.kind)+1.3])
   for(const [name,time] of points){
    const out=await page.evaluate(({time,cap})=>{
     const {director,scene}=study
     const viewport=cap===18?[640,360]:[640,400]
     director.resize(...viewport);scene.resize(...viewport,0)
     const shots=director.active(time)
     scene.draw(time,time,1,shots)
     const image=scene.gl.canvas.toDataURL('image/png')
     return {image,count:shots.length,limit:director.limit,gl:scene.gl.getError(),triangles:scene.renderer.info.render.triangles,scene:scene.place.id,cues:director.cues().length,blooming:shots.filter(r=>r.age>=0&&r.age<2.5).map(r=>r.kind)}
    },{time,cap})
    assert.equal(out.scene,p.scene);assert.equal(out.cues,p.cues.length)
    assert.equal(out.limit,cap);assert.ok(out.count>0&&out.count<=cap);assert.equal(out.gl,0)
    if(name==='2026'||name==='2027')assert.deepEqual(out.blooming.filter(k=>k.startsWith('digit')).map(k=>k.slice(-1)),Array.from(name))
    const {image,...stats}=out
    await writeFile(resolve(dest,p.id+'-'+cap+'-'+name+'.png'),Buffer.from(image.split(',')[1],'base64'))
    report.push({id:p.id,cap,name,time,...stats});console.log(p.id,cap,name,time,out.count,out.triangles)
   }
   if(refresh&&cap===32){
    // The hover preview is a real 16-frame film strip, not an invented image.
    let start=at.finale-.8
    if(p.id==='new-year')start=expected.rows.filter(r=>r.kind.startsWith('digit'))[4].at+flightTime('digit2')+.12
    const result=await page.evaluate(({start})=>{
     const {director,scene}=study
     director.resize(432,243);scene.resize(432,243,0)
     const c=document.createElement('canvas'),ctx=c.getContext('2d')
     c.width=288;c.height=162*16;ctx.imageSmoothingQuality='high'
     for(let i=0;i<16;i++){
      const t=start+i*.14
      scene.draw(t,t,1,director.active(t))
      ctx.drawImage(scene.gl.canvas,0,i*162,c.width,162)
     }
     return {data:c.toDataURL('image/webp',.86),gl:scene.gl.getError()}
    },{start})
    assert.equal(result.gl,0);assert.ok(result.data.startsWith('data:image/webp;'))
    await writeFile(resolve(posterDir,p.id+'.webp'),Buffer.from(result.data.split(',')[1],'base64'))
    console.log(p.id,'poster refreshed')
   }
  }
 }
 assert.deepEqual(errors,[])
 await writeFile(resolve(dest,'report.json'),JSON.stringify({report,errors},null,2))
}finally{await browser.close()}
