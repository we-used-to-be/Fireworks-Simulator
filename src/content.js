// Trusted built-in assets. No scripts or remote URLs from saved shows are loaded.
import {sceneSpec,surfaces} from './format.js'
import {sceneAliases} from './sceneCatalog.js'
import fuji from '../assets/fuji.webp'
import uyuni from '../assets/uyuni.webp'
import tekapo from '../assets/tekapo.webp'
import lijiang from '../assets/lijiang.webp'
import ridge from '../assets/ridge.webp'
import water from '../assets/water.mp3'
import night from '../assets/night.mp3'
import bloom from '../assets/bloom.wav'
import crack from '../assets/crack.wav'

export const shoreline=Object.freeze({
  name:'冷蓝苇岸',bed:[.56,.98,.91,1.65,780],surface:'reeds',wave:1,
  id:'reed-bank', plate:ridge, horizonUV:.233, moonU:.8,
  ambience:{water,night}, music:null
})

// Bed order: water gain, water rate, insect gain, wind gain, low-pass frequency.
export const places=new Map([
  shoreline,
  {id:'fuji',name:'富士山河口湖',plate:fuji,horizonUV:.145,moonU:.791,
   surface:'lake',wave:.45,bed:[.48,.81,.07,.59,590]},
  {id:'uyuni',name:'乌尤尼盐沼',plate:uyuni,horizonUV:.15,moonU:-1,
   surface:'salt',wave:.037,bed:[.046,.63,0,1.44,370]},
  {id:'tekapo',name:'特卡波湖',plate:tekapo,horizonUV:.194,moonU:-1,
   surface:'alpine',wave:1.16,bed:[.33,.74,.02,1.68,530]},
  {id:'lijiang',name:'桂林漓江',plate:lijiang,horizonUV:.205,moonU:.279,
   surface:'river',wave:.72,bed:[.74,1.19,.62,.87,970]},
].map(({ambience,music,...spec})=>[spec.id,sceneSpec(spec)]))
for(const [id,target] of Object.entries(sceneAliases)){
  const replacement=places.get(target)
  places.set(id,{...replacement,id,name:replacement.name+'（旧景替代）',replacement:target})
}
export {surfaces}

export const goldenShell=Object.freeze({
  id:'chrysanthemum', name:'金菊',
  samples:{bloom,crack}
})
