// Chapter boundaries follow the authored launches. They deliberately live
// outside the v1 cue data so saved shows do not need a format migration.
export const acts={
  letter:[[0,'金扇初开'],[12,'隔岸来信'],[31,'红花入水'],[47,'锦冠谢幕']],
  crossing:[[0,'蓝星启航'],[43,'渡口回声'],[103,'双岸交汇'],[153,'银柳满天']],
  mirror:[[0,'金红晨昏'],[94,'碧海星潮'],[187,'玫瑰余光'],[282,'水天合璧']],
  'new-year':[[0,'开场金扇'],[14,'告别 2026'],[29,'迎接 2027'],[44,'新年星冠']],
  starlight:[[0,'初星'],[12,'对岸星环'],[31,'银雨'],[46,'柳色归湖']],
  aurora:[[0,'极夜'],[14,'雪岭星雨'],[42,'冰海追光'],[76,'银冠入海']],
  'mountain-song':[[0,'山前暖金'],[57,'月下蓝银'],[80,'金柳归来'],[101,'三层终章']],
  'victoria-harbour':[[0,'金银开幕'],[17.72,'三层星海'],[30.9,'红金流光'],[46.11,'青绿裂星'],[61.93,'星雨余辉'],[74.62,'海天终章']]
}

export function nextKey(keys,current,mode,random=Math.random){
  if(mode==='loop'||!keys.length)return null
  const rest=keys.filter(key=>key!==current)
  if(!rest.length)return null
  if(mode==='random')return rest[Math.floor(random()*rest.length)]
  return keys[(keys.indexOf(current)+1)%keys.length]
}

// Keys alone are stored. A late module or a draft that could not be loaded
// is skipped without throwing away the user's saved position in the list.
export function collection(storage,persistent=()=>true){
  const id='afterglow.collection.v1'
  let state={liked:[],queue:[]},locked=false,raw=null
  try{
    raw=storage?.getItem(id)??null
    if(raw!==null&&raw!==undefined){
      const data=JSON.parse(raw)
      for(const key of ['liked','queue']){
        if(!Array.isArray(data[key])||!data[key].every(v=>typeof v==='string'))throw Error()
        state[key]=Array.from(new Set(data[key]))
      }
    }
  }catch{locked=true}
  function save(){
    if(!storage||locked)return false
    try{
      // Match the draft store's conflict policy: a second tab may keep its
      // own marks for this session, but must not erase a newer saved list.
      if((storage.getItem(id)??null)!==raw){locked=true;return false}
      const stable=k=>!k.startsWith('module:')&&!k.startsWith('session:')&&persistent(k)
      const next=JSON.stringify({liked:state.liked.filter(stable),queue:state.queue.filter(stable)})
      storage.setItem(id,next)
      raw=next
      return true
    }catch{return false}
  }
  return {
    save,
    list(type,items,keyOf){
      if(type==='all')return items
      const byKey=new Map(items.map(p=>[keyOf(p),p]))
      return state[type].map(key=>byKey.get(key)).filter(Boolean)
    },
    has:(type,key)=>state[type].includes(key),
    toggle(type,key){
      const list=state[type],i=list.indexOf(key)
      if(i<0)list.push(key)
      else list.splice(i,1)
      return save()
    },
    earlier(key,previous){
      const list=state.queue,i=list.indexOf(key),j=list.indexOf(previous)
      if(j<0||i<=j)return false
      list.splice(i,1);list.splice(j,0,key)
      return save()
    },
    remove(key){
      for(const type of ['liked','queue'])state[type]=state[type].filter(k=>k!==key)
      return save()
    }
  }
}
