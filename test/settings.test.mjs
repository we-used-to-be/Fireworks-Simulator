import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
test('settings excludes the duplicated show controls, retains hidden module support and narrow-only guide entry',()=>{
  const html=read('../src/index.html'),css=read('../src/controls.css')
  assert.match(html,/<section id="library"[^>]*hidden/)
  assert.doesNotMatch(html,/id="replayQuick"|id="recordQuick"/)
  assert.match(html,/id="moduleImport" hidden/)
  assert.match(html,/id="helpQuick"/)
  assert.match(css,/#quickActions\{display:none/)
  assert.match(css,/@media\(max-width:1120px\)\{\s*#quickActions\{display:flex\}/)
})
