import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'

test('built-in menus get compact previews, while imported scenes retain their own original plate URL',async()=>{
  const result=await build({entryPoints:['src/previews.js'],bundle:true,format:'esm',write:false,loader:{'.webp':'dataurl'}})
  const {previewFor}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'))
  for(const id of ['reed-bank','fuji','uyuni','tekapo','lijiang']){
    const source=previewFor({id,plate:'original'})
    assert.ok(source.startsWith('data:image/webp;base64,'),id)
    assert.ok(source.length<64*1024,id)
  }
  assert.equal(previewFor({id:'custom',plate:'blob:local'}),'blob:local')
  // A duplicate placement from an unknown import does not use the built-in map.
  assert.equal(previewFor({id:'constructor',plate:'blob:local'}),'blob:local')
})
