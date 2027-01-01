import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
const source=resolve(process.argv[2]||'烟花模拟器.html')
const resultDir=process.argv[3]&&resolve(process.argv[3])
if(resultDir)mkdirSync(resultDir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.LAKE_CHROME||'/tmp/chromium',args:['--no-zygote','--in-process-gpu','--disable-gpu-compositing','--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:640,height:400},reducedMotion:'reduce',deviceScaleFactor:1})
 const errors=[];page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error'&&/webgl|shader/i.test(m.text()))errors.push(m.text())})
 await page.goto(pathToFileURL(source).href+'?measure=1')
 await page.waitForFunction(()=>!!window.study,{},{timeout:90000})
 const result=await page.evaluate(extreme=>{
  study.render(0)
  const {scene,director}=study
  const {gl,renderer}=scene
  const rows=Array.from({length:128},(_,i)=>({kind:['peony','heart','digit2','willow'][i%4],x:.11+(i%12)*.07,y:.19+(i%3)*.09,gap:0,color:['#efb764','#ef608c','#71beff','#d8ff95'][i%4]}))
  const select=document.querySelector('#liveCapacity')
  const syncPixel=new Uint8Array(4)
  const draw=(t,shots)=>{scene.draw(t,t,1,shots);gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,syncPixel)}
  function skyPixels(){
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,sky=Math.round(h*.575),pix=new Uint8Array(w*sky*4)
   gl.readPixels(0,h-sky,w,sky,gl.RGBA,gl.UNSIGNED_BYTE,pix)
   let bright=0,hot=0,veryHot=0
   for(let i=0;i<pix.length;i+=4){
    const value=Math.max(pix[i],pix[i+1],pix[i+2])
    if(value>=128)bright++
    if(value>=200)hot++
    if(value>=250)veryHot++
   }
   return {bright:bright/(w*sky),hot:hot/(w*sky),veryHot:veryHot/(w*sky)}
  }
  const results=[]
  for(const cap of ['18','32','64','128']){
   select.value=cap;select.dispatchEvent(new Event('input'))
   if(!director.play('score',rows))throw Error('play failed')
   const shots=director.active(4.4)
   draw(4.4,shots)
   const ms=[]
   for(let i=0;i<3;i++){const start=performance.now();draw(4.4,shots);ms.push(performance.now()-start)}
   results.push({cap,count:shots.length,ms:ms.sort((a,b)=>a-b).map(v=>Math.round(v)),triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,smoke:scene.u.count.value,error:gl.getError(),...skyPixels(),png:gl.canvas.toDataURL('image/png')})
  }
  // A faded shell must not leave a bright lamp or smoke. Compare the same
  // explicitly authored single shot, including every pixel of sky output.
  const one=director.active(4.4).slice(0,1)
  const fades=[]
  for(const fade of [1,.5,0]){
   draw(4.4,one.map(s=>({...s,fade})))
   fades.push({fade,light:scene.u.lamp.value.length(),smoke:scene.u.emitterFade?.value[0],...skyPixels(),error:gl.getError()})
  }
  const extremes=[]
  if(extreme){
   select.value='128';select.dispatchEvent(new Event('input'))
   for(const kind of ['heart','digit8','chrysanthemum']){
    const dense=rows.map(r=>({...r,kind}))
    if(!director.play('score',dense))throw Error('extreme play failed')
    const shots=director.active(4.4)
    draw(4.4,shots)
    const ms=[]
    for(let i=0;i<3;i++){const start=performance.now();draw(4.4,shots);ms.push(performance.now()-start)}
    extremes.push({kind,count:shots.length,ms:ms.sort((a,b)=>a-b).map(v=>Math.round(v)),triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,smoke:scene.u.count.value,error:gl.getError(),...skyPixels(),png:gl.canvas.toDataURL('image/png')})
   }
  }
  return {results,fades,extremes}
 },process.env.DENSITY_EXTREME==='1')
 const results=result.results.map(({png,...stats})=>{
  if(resultDir)writeFileSync(resolve(resultDir,stats.cap+'.png'),Buffer.from(png.split(',')[1],'base64'))
  return stats
 })
 assert.deepEqual(results.map(r=>r.count),[18,32,64,128])
 assert.ok(results.every(r=>r.error===0&&r.smoke<=18&&r.bright>0))
 assert.deepEqual(errors,[])
 const extremes=result.extremes.map(({png,...stats})=>{
  if(resultDir)writeFileSync(resolve(resultDir,'extreme-'+stats.kind+'.png'),Buffer.from(png.split(',')[1],'base64'))
  return stats
 })
 assert.ok(extremes.every(r=>r.count===128&&r.error===0&&r.smoke<=18&&r.bright>0))
 const [full,half,zero]=result.fades
 if(zero.smoke!==undefined){
  assert.equal(full.smoke,1);assert.equal(half.smoke,.5);assert.equal(zero.smoke,0)
  assert.ok(Math.abs(half.light-full.light*.5)<1e-6)
  assert.equal(zero.light,0)
  assert.ok(zero.bright<half.bright&&half.bright<full.bright)
  assert.ok(results[3].bright>=results[0].bright*.85,'128-shell dense fixture loses too much sky brightness')
 }
 const report={source,results,extremes,fades:result.fades,softwareRenderer:true,viewport:[640,400],metric:'warmed draw + gl.finish + 1 pixel readback, not FPS; brightness measured over top 57.5% of sky/frame'}
 console.log(JSON.stringify(report,null,2))
 if(resultDir)writeFileSync(resolve(resultDir,'report.json'),JSON.stringify(report,null,2))
}finally{await browser.close()}
