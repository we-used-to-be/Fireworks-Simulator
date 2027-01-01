import {MAX_CUES,MAX_LIVE,VERSION,requireField,scoreSpec,availableScenes,liveLabel} from './format.js'
import {sceneFor} from './sceneCatalog.js'
import {ASCENT} from './director.js'
import {shellProfiles} from './profiles.js'

export const SCORE_BYTES=128*1024
export function duration(period){
  const seconds=Math.ceil(period)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
export function readScore(text,places){
  requireField(new TextEncoder().encode(text).length<=SCORE_BYTES,'编排','JSON 不能超过 128 KiB')
  const source=text.trim()
  const fenced=/^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(source)
  let data
  try{data=JSON.parse(fenced?.[1]??source)}catch{throw Error('JSON 格式错误，请检查双引号、逗号和括号')}
  requireField(data&&typeof data==='object','编排','请提供编排对象或步骤数组')
  if(Array.isArray(data))data={cues:data}
  const {version=VERSION,...spec}=data
  requireField(version===VERSION,'version','只支持版本 1')
  requireField(!['scores','scenes','flowers','credit'].some(key=>Object.hasOwn(spec,key)),'编排','暂不开放完整模块导入；请粘贴单场烟花秀 JSON 或步骤数组')
  const slots=new Map(Object.entries(shellProfiles).map(([id,p])=>[id,p.slot]))
  const {name,scene,cues,description}=scoreSpec({id:'local',name:'我的烟花秀',...spec},slots,places,'编排')
  return {version,name,scene,cues,...description===undefined?{}:{description}}
}

export function promptFor(places,current,seconds,capacity=MAX_LIVE){
  const scenes=availableScenes(places).map(s=>[s.id,s.name])
  current=sceneFor(current)
  if(!scenes.some(([id])=>id===current))current=scenes[0][0]
  const kinds=Object.values(shellProfiles).map(p=>[p.id,p.name,p.shape,p.slot,p.low?0:Number(ASCENT.toFixed(2))])
  const example={version:VERSION,name:'湖心回声',scene:current,cues:[
    {kind:'chrysanthemum',x:.5,y:.24,gap:.5},
    {kind:'peony',x:.26,y:.38,gap:4},
    {kind:'peony',x:.74,y:.38,gap:0}
  ]}
  return [
    '请为《烟花模拟器》的游玩模式设计一场约 '+seconds+' 秒的原创循环烟花秀。请将完整合法 JSON 对象放在一个标记为 json 的代码块中，提供可一键复制的版本；代码块内不要说明、注释或省略号，代码块外不要输出其他内容。',
    '场景表 [ID,名称] '+JSON.stringify(scenes),
    '花型表 [ID,名称,基础形状,从触发开始的占位秒数,触发到绽放的秒数] '+JSON.stringify(kinds)+'。包含当前已注册的内置和自定义花型；自定义花型的基础形状决定其视觉效果。',
    '场景和花型只能使用表中的 ID，scene 优先用当前场景 '+current+'。未指定 color 时，内置花型配色由播放器随机选择，爱心和数字每枚使用单色，烟雾也由播放器处理；不能假设不同枚自动同色。',
    '苇岸适合两侧应答，富士山左侧留出山体，盐沼可用低空花阵突出镜像，特卡波湖适合流星般的追逐，漓江两侧山高、宜集中在中间。',
    '金菊有放射状长尾，牡丹球形缓落，垂柳缓慢下落，星环轮廓清晰，瀑布从横排向下展开，土星是带金环的星球，爱心是单层实心心形。digit0–digit9 为独立数字花型，组合年份时按顺序放在相同 y，x 可取 .23、.41、.59、.77；gap=0 同时绽放，建议避开其他高空花型。水上花火和凤尾贴近水面或地面，y 控制规模。千轮菊、交叉星在主爆后分裂，游星会转向，变色菊渐变，锦冠舒展下垂。金色锦柳以金色细长尾弧层层垂落；环形双层牡丹由大小两层立体花冠绽放；银色闪烁星雨为散开的银色星点不规则闪烁下落。三款均可指定颜色，可单独观赏或少量间隔层叠。金色裂星簇 goldcluster 是疏朗高空大冠上的独立小金菊簇，主爆约 1.14 秒后错开闪亮；适合和银色星雨、金菊错层铺排，不是高密二重爆。',
    '水母烟花 jellyrise 从水面依次升起 13 朵小花，y 越小升得越高。万星二重爆 supernova 是大型高空花，主爆后 1.34 秒再爆成密集亮点，适合画面中央的高潮。',
    '顶层仅写 version（数字 1）、name（1–20 字纯文本）、description（可选，160 字以内纯文本简介）、scene 和 cues（可含 1–'+MAX_CUES+' 枚，按发射顺序排列）。每枚必填 kind、x、y、gap，可选 power、trail、color。不要输出其他字段。整份 UTF-8 JSON 不超过 128 KiB。',
    '可选参数：power 为烟花大小倍率 0.65–1.45，默认 1；实际大小可能受画面边界限制。trail 为尾迹长度倍率 0.5–1.5，默认 1；实际尾迹受播放器上限限制。color 为六位十六进制颜色字符串，如 #ff6644；希望同色时对各枚明确指定相同 color，不指定则使用播放器配色。',
    'x、y、gap 都是数字。左上角为原点，x 从左到右 0.09–0.91，y 从高到低 0.16–0.48。gap 为距上一枚发射的秒数，范围 0–15，最多两位小数。首枚 gap 为开场等待；后续每枚 gap 是相对于紧邻上一枚的发射时间，不是绝对时间。gap 必须逐枚处于 0–15 秒（含边界），0 表示与上一枚同时触发；不得写负数或超过 15 的间隔，也不要添加空步骤。若需要更长的静默，请调整编排，不能用超限 gap 或虚构步骤。',
    '凤尾和水上花火在触发时立即绽放，水母烟花立即开始接力上升。其余花型发射后约 '+ASCENT.toFixed(2)+' 秒绽放。若要贴水花和空中花同开，应晚 3.07 秒触发贴水花。逐枚累加 gap 得发射时刻 t。每枚在 [t, t+占位秒数) 占一席，含升空和余烬。当前播放档位：'+liveLabel(capacity)+'。创作与导入没有固定18枚并发限制，不需要等待冷却；可在上一波余烬尚未消散时安排下一波，允许交叠、连续齐射。尽量将峰值控制在所选档位（最高128枚）。超出时播放会优先保护后续齐射，先削减较早烟花的旧余烬，再压缩部分普通烟花的数量与粒子密度，不延迟原有节奏。数字组合请使用同一发射时刻、连续排列，确保完整；不要用普通花型夹在数字之间。',
    '整场循环时长 = 所有步骤中最大的 (t+占位秒数) 再加 2 秒，而非 gap 之和。逐枚累加 gap 时将发射时刻四舍五入到 0.01 秒；请让计算出的循环时长尽量接近 '+seconds+' 秒。循环末尾会等待余烬结束再加 2 秒，然后重新开始。',
    '输出前逐枚检查：ID 与字段合法、数字在范围内、评估同时占位峰值与当前播放档位（不是只数同一时刻发射的枚数）、总数不超过 '+MAX_CUES+' 枚、目标时长接近要求；不要用省略号或重复标记代替实际步骤。',
    '用醒目的开场建立主题，以左右对称、同色铺排、高空和低空分层齐放为主。让同一种或两种花型成组绽放，穿插短暂追逐，少用独花。终场分层齐放，让长尾自然落尽。允许高潮阶段密集交叠，利用错层、色彩和节拍形成连贯的波次；避免全程机械等间隔。',
    '以下仅示范格式，请输出符合目标时长的完整编排。',
    JSON.stringify(example)
  ].join('\n')
}
