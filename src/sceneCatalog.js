// Independent built-in scene registry metadata: assets are resolved by content.js.
// The original IDs (including explicitly retired catalog choices) remain reserved.
export const activeSceneIds=Object.freeze(['reed-bank','fuji','uyuni','tekapo','lijiang'])
// Keep v1 identifiers in user scores. Only the rendered plate and its settings change.
export const sceneAliases=Object.freeze({
  baikal:'tekapo',glacier:'fuji',maldives:'uyuni',geneva:'reed-bank',
  matheson:'fuji','crater-lake':'tekapo',lofoten:'fuji','cabo-roca':'uyuni'
})
export const sceneFor=id=>Object.hasOwn(sceneAliases,id)?sceneAliases[id]:id

// Original plate metadata for the archival preparation and comparison tools.
export const newSceneSpecs=/* @__PURE__ */ Object.freeze([
  {id:'matheson',name:'马瑟森湖',plate:'matheson.jpg',horizonUV:.17677,moonU:-1,focusU:.48,
   surface:'harbor',wave:.24,bed:[.22,.72,.10,.43,540]},
  {id:'crater-lake',name:'火山口湖',plate:'crater-lake.jpg',horizonUV:.11070,moonU:-1,focusU:.64,
   surface:'harbor',wave:.58,bed:[.33,.81,.015,.96,620]},
  {id:'lofoten',name:'罗弗敦峡湾',plate:'lofoten.jpg',horizonUV:.20580,moonU:-1,focusU:.43,
   surface:'harbor',wave:.28,bed:[.27,.76,0,1.12,510]},
  {id:'cabo-roca',name:'罗卡角海岸',plate:'cabo-roca.jpg',horizonUV:.37037,moonU:-1,focusU:.77,
   surface:'harbor',wave:1.08,bed:[.76,1.12,0,1.36,820]},
])
export const builtInSceneIds=Object.freeze([...activeSceneIds,...Object.keys(sceneAliases)])
export const maxImportedScenes=6
