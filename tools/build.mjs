import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const root=fileURLToPath(new URL('..',import.meta.url))
const source=path=>readFile(resolve(root,path),'utf8')

export async function playerTemplate(){
  const controls=(await Promise.all(['controls','scenery','studio','output','viewerBar'].map(name=>source('src/'+name+'.css')))).join('\n')
  const licenses=await Promise.all(['three','mediabunny'].map(name=>source('node_modules/'+name+'/LICENSE')))
  const projectLicense=await source('LICENSE')
  const {version}=JSON.parse(await source('node_modules/mediabunny/package.json'))
  licenses[1]='Mediabunny '+version+' (MPL 2.0) · Source: https://registry.npmjs.org/mediabunny/-/mediabunny-'+version+'.tgz\n'+licenses[1]
  // Shared copies start from this clean shell. Never serialize live DOM, file
  // names, other drafts, settings or anything injected by a browser extension.
  const page=(await source('src/index.html')).replace('</style>',()=>controls+'\n</style>')
    .replace('<!--LICENSE-->',()=> '<!--\n'+[projectLicense,...licenses].join('\n\n')+'\n-->')
  return page
}

export async function buildStandalone(page){
  page??=await playerTemplate()
  const {outputFiles}=await build({
    absWorkingDir:root,entryPoints:['src/main.js'],bundle:true,format:'iife',target:'chrome110',write:false,
    define:{__LAKE_TEMPLATE__:JSON.stringify(page)},
    loader:{'.png':'dataurl','.jpg':'dataurl','.webp':'dataurl','.mp3':'dataurl','.wav':'dataurl','.glsl':'text'},
    minify:true,legalComments:'inline'
  })
  const script=outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
  return {html:page.replace('/* BUNDLE */',()=>script),script}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {html}=await buildStandalone()
  await writeFile('烟花模拟器.html',html)
  console.log((Buffer.byteLength(html)/1048576).toFixed(2)+' MiB')
}
