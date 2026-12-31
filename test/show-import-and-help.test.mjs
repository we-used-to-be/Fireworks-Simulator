import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readScore} from '../src/scoreJson.js'
import {builtInSceneIds} from '../src/sceneCatalog.js'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
test('temporary module entry is hidden but implementation and single-show import remain',()=>{
  const html=read('../src/index.html')
  assert.match(html,/<div id="moduleImport" hidden>/)
  assert.match(html,/<button[^>]*id="loadPack"/)
  assert.match(html,/<button[^>]*id="jsonTab"/)
  assert.match(html,/<button[^>]*id="loadScore"/)
  assert.doesNotMatch(html.slice(html.indexOf('id="guideBody"')),/导入本地模块|导入模块只在本次窗口有效/)
})
test('single-show import reports full module format without suggesting the hidden entry',()=>{
  const scenes=new Set(builtInSceneIds)
  assert.throws(()=>readScore(JSON.stringify({version:1,scores:[]}),scenes),/暂不开放完整模块导入/)
  const p=readScore(JSON.stringify({version:1,name:'可导入',scene:'fuji',cues:[{kind:'peony',x:.5,y:.24,gap:0}]}),scenes)
  assert.equal(p.name,'可导入')
})
test('help has five named sections, discoverable keys, and preserves credit hooks',()=>{
  const html=read('../src/index.html')
  const guide=html.slice(html.indexOf('id="guideBody"'))
  for(const title of ['基础操作','烟花秀与录制','快捷键','观赏设置','关于项目'])assert.ok(guide.includes('<h2>'+title+'</h2>'),title)
  for(const key of ['Q','V','E','D','A','S','Enter','Esc','H','F','M','R','空格'])assert.ok(guide.includes('<kbd>'+key+'</kbd>'),key)
  assert.match(guide,/id="soundCredit"/)
  assert.match(guide,/id="liveLimit"/)
})
test('JSON import has logical groups and controlled focus and scrolling',()=>{
  const html=read('../src/index.html'),css=read('../src/controls.css')
  assert.equal((html.match(/class="scoreImportGroup"/g)||[]).length,2)
  assert.match(html,/id="scoreText"[^>]*aria-describedby="scoreCheck"/)
  assert.match(css,/#jsonView textarea\{[^}]*resize:none[^}]*\}/)
  assert.match(css,/#jsonView textarea:focus\{[^}]*outline:none[^}]*\}/)
})
