import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
test('standalone source does not ship a community mode or its builder',()=>{
  assert.equal(existsSync(new URL('../src/online/',import.meta.url)),false)
  assert.equal(existsSync(new URL('../tools/build-online.mjs',import.meta.url)),false)
  const manifest=JSON.parse(read('../package.json'))
  assert.deepEqual(Object.keys(manifest.scripts).sort(),['build','test'])
})
test('offline controls have no cross-page mode selector or network navigation',()=>{
  const source=['viewerBar.js','viewerBar.css','viewerHints.js','main.js','output.js','index.html'].map(path=>read('../src/'+path)).join('\n')
  assert.doesNotMatch(source,/viewer-modes|viewer-mode|online-controls|许愿模式|愿望池|\/api\/v1/)
  assert.doesNotMatch(read('../src/viewerBar.js'),/fetch\(|location\.assign/)
  assert.doesNotMatch(read('../src/output.js'),/fetch\(/)
})
