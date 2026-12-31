// Geometry is determined by the trusted particle generator and fireworks()
// topology (shape, low flag, digit). Name, tint, tail and per-shot appearance
// are uniforms/state, not vertex data; aliases can share static meshes safely.
export function shellCache(make){
  const groups=new Map()
  return {
    resolve(profile){
      let variants=groups.get(profile.generate)
      if(!variants)groups.set(profile.generate,variants=new Map())
      const topology=profile.shape+'|'+Number(!!profile.low)+'|'+(profile.digit??'')
      if(!variants.has(topology))variants.set(topology,make(profile))
      return variants.get(topology)
    },
    dispose(){
      for(const variants of groups.values())for(const {flower,comet,secondary} of variants.values()){
        for(const mesh of [flower,comet,secondary])if(mesh){mesh.material.dispose();mesh.geometry.dispose()}
      }
      groups.clear()
    }
  }
}
