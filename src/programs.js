import {cue} from './director.js'

// Create fresh rows so editing an example never changes the next copy.
export function trio(){
  return [cue(.28,.34,0),cue(.7,.31,1.5),cue(.49,.265,1.5)]
}
export function volley(){
  // Leave the upper centre open for the long falling crown.
  return [
    cue(.13,.26,0,'willow'),cue(.30,.20,0,'saturn'),cue(.50,.25,0),
    cue(.70,.20,0,'saturn'),cue(.87,.26,0,'willow'),
    cue(.095,.46,0,'ring'),cue(.23,.39,0,'peony'),cue(.365,.45,0),
    cue(.50,.47,0,'cascade'),cue(.635,.45,0),cue(.77,.39,0,'peony'),cue(.905,.46,0,'ring')
  ]
}
export function lakeside(){
  return [
    cue(.47,.30,.5),
    cue(.25,.34,8),cue(.74,.32,1.25),cue(.5,.247,1.25),
    cue(.16,.36,9.5),cue(.84,.36,0),cue(.38,.26,.75),cue(.62,.26,0)
  ]
}
