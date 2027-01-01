import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch({executablePath:process.env.LAKE_CHROME||'/tmp/chromium',args:['--no-zygote','--in-process-gpu','--disable-gpu-compositing','--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:640,height:400},reducedMotion:'reduce',deviceScaleFactor:1})
 const errors=[];page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(pathToFileURL(resolve('烟花模拟器.html')).href+'?measure=1')
 await page.waitForFunction(()=>!!window.study,{},{timeout:90000})
 const res=await page.evaluate(()=>{
  study.render(0)
  const select=document.querySelector('#liveCapacity')
  const rows=Array.from({length:128},(_,i)=>({kind:['peony','heart','digit2','willow'][i%4],x:.11+(i%12)*.07,y:.19+(i%3)*.09,gap:0}))
  const {scene,director}=study
  const results=[]
  for(const cap of ['18','32','64','128']){
   select.value=cap;select.dispatchEvent(new Event('input'))
   if(!director.play('score',rows))throw Error('play failed')
   const shot=director.active(4.4)
   const start=performance.now()
   scene.draw(4.4,4.4,1,shot)
   const gl=scene.gl
   gl.finish()
   results.push({cap,active:shot.length,gl:gl.getError(),ms:Math.round(performance.now()-start),triangles:scene.renderer.info.render.triangles,smoke:scene.u.count.value})
  }
  return {results,authored:director.cues().length}
 })
 assert.deepEqual(res.results.map(r=>r.active),[18,32,64,128])
 assert.ok(res.results.every(r=>r.gl===0&&r.smoke<=18))
 assert.equal(res.authored,128)
 console.log(JSON.stringify(res))
 await page.evaluate(()=>{study.director.play('free');document.body.classList.remove('quiet');document.querySelector('#panel').showModal()})
 await page.locator('#liveCapacityPicker').click()
 await page.locator('#liveCapacityMenu [data-value="48"]').click()
 assert.equal(await page.locator('#liveCapacity').inputValue(),'48')
 await page.reload()
 await page.waitForFunction(()=>!!window.study,{},{timeout:90000})
 assert.equal(await page.locator('#liveCapacity').inputValue(),'48')
 assert.equal(await page.evaluate(()=>study.director.limit),48)
 await page.evaluate(()=>{study.render(0);document.querySelector('#scoreHub').showModal();document.querySelector('#addScore').click();document.querySelector('#jsonTab').click()})
 await page.locator('#scoreText').fill(JSON.stringify({version:1,name:'压力测试',scene:'fuji',cues:Array.from({length:64},(_,i)=>({kind:'peony',x:.1+(i%8)*.1,y:.25,gap:0}))}))
 assert.ok(await page.locator('#loadScore').isEnabled())
 assert.match(await page.locator('#scoreCheck').textContent(),/峰值 64 枚/)
 assert.deepEqual(errors,[])
 console.log('PASS settings picker, persistence, dense JSON import')
}finally{await browser.close()}
