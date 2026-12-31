import {viewerGuide} from './viewerHints.js'

// A touch tap can leave :hover and focus-within set long after the finger
// lifts. Preserve genuine keyboard focus without treating those as activity.
export function viewerControlsEngaged(bar,{hover=false}={}){
  if(matchMedia('(hover:none) and (pointer:coarse)').matches)return bar.matches(':has(:focus-visible)')
  return bar.matches(hover?':focus-within,:hover':':focus-within')
}

// Arrange the standalone viewer controls without leaving the page.
export function bindViewerBar({bar,sound,settings,fullscreen}){
  bar.classList.add('viewer-bar')
  bar.prepend(sound)
  bar.append(settings,fullscreen)
  return viewerGuide(bar)
}
