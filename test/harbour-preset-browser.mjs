// Real standalone-browser acceptance and generation of the eighth show card.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {festivals} from '../src/festivals.js'
import {score} from '../src/director.js'
import {flightTime,shellProfiles} from '../src/profiles.js'

const p=festivals.find(p=>p.id==='victoria-harbour'),s=score(p.cues)
assert.ok(p);const dest=resolve(process.argv[2]||'output/harbour-preview')
await mkdir(dest,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.LAKE_CHROME||'/tmp/chromium',
 args:['--no-sandbox','--no-zygote','--in-process-gpu','--disable-gpu-compositing','--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const log=[],report=[]
try{
 const page=await browser.newPage({viewport:{width:640,height:400},deviceScaleFactor:1,reducedMotion:'reduce'})
 page.setDefaultTimeout(90000)
 page.on('pageerror',e=>log.push(String(e)))
 await page.goto(pathToFileURL(resolve('烟花模拟器.html')).href+'?measure=1')
 await page.waitForFunction(()=>!!window.study)
 await page.context().setOffline(true)
 await page.evaluate(()=>study.render(0))
 const capture=async(name,time,cap)=>{
   const r=await page.evaluate(({time,cap})=>{
    const {director,scene}=study
    director.resize(640,400);scene.resize(640,400,0)
    const shots=director.active(time)
    scene.draw(time,time,1,shots)
    const image=scene.gl.canvas.toDataURL('image/png')
    return {image,active:shots.length,kind:shots.map(r=>r.kind),limit:director.limit,gl:scene.gl.getError(),
       tris:scene.renderer.info.render.triangles,cues:director.cues().length}
   },{time,cap})
   assert.equal(r.gl,0);assert.equal(r.limit,cap);assert.ok(r.active>0&&r.active<=cap)
   const {image,...stats}=r;await writeFile(resolve(dest,name+'.png'),Buffer.from(image.split(',')[1],'base64'))
   report.push({name,time,cap,...stats});console.log(name,stats.active,stats.tris)
 }
 // Confirm the new shape is listed and renders on its own before seeing it in a crowd.
 assert.ok(await page.locator('#kind option[value="goldcluster"]').count())
 await page.evaluate(async()=>{
  await study.switchPlace('uyuni');study.director.setLiveLimit(32,0)
  if(!study.director.play('score',[{kind:'goldcluster',x:.5,y:.26,gap:0,power:1.2,color:'#ffce6b'}]))throw Error('new flower failed')
 })
 for(const a of [1.35,1.75,2.2])await capture('goldcluster-'+a,flightTime('goldcluster')+a,32)
 for(const cap of [32,18]){
  await page.evaluate(cap=>{const select=document.querySelector('#liveCapacity');select.value=String(cap);select.dispatchEvent(new Event('input'))},cap)
  await page.keyboard.press('e');await page.waitForSelector('#scoreHub',{state:'visible'})
  assert.equal(await page.locator('#showCards .showCard[data-key^="preset:"]').count(),8)
  const card=page.locator('[data-key="preset:victoria-harbour"]')
  await card.locator('.showSelect').click();await page.locator('#applyShow').click()
  await page.waitForFunction(({scene,period})=>study.scene.place.id===scene&&study.director.period===period,{scene:p.scene,period:s.period})
  for(const t of cap===32?[25,35,50.4,55.8,59.2,72.8,83.4,88.9]:[25,55.8,59.2,88.9]){
   await capture('harbour-'+cap+'-'+t,t,cap)
   assert.equal(report.at(-1).cues,198)
  }
  if(cap===32&&process.argv.includes('--poster')){
   // Showcase the new flower, not merely a copy of another preset's image.
   const a=s.rows.filter(r=>r.kind==='goldcluster'&&r.at>=50&&r.at<53)[0]
   const start=a.at+flightTime(a.kind)+.7
   const r=await page.evaluate(start=>{
    const {director,scene}=study
    director.resize(432,243);scene.resize(432,243,0)
    const c=document.createElement('canvas'),g=c.getContext('2d');c.width=288;c.height=162*16
    g.imageSmoothingQuality='high'
    for(let i=0;i<16;i++){
     const time=start+i*.14;scene.draw(time,time,1,director.active(time))
     g.drawImage(scene.gl.canvas,0,i*162,c.width,162)
    }
    return {image:c.toDataURL('image/webp',.86),gl:scene.gl.getError()}
   },start)
   assert.equal(r.gl,0);assert.ok(r.image.startsWith('data:image/webp;'))
   await writeFile(resolve('assets/previews/shows/victoria-harbour.webp'),Buffer.from(r.image.split(',')[1],'base64'))
  }
 }
 assert.deepEqual(log,[])
 await writeFile(resolve(dest,'report.json'),JSON.stringify({period:s.period,peak:s.peak,report,log},null,2))
}finally{await browser.close()}
