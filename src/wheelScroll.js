// Only pure vertical wheel input is redirected. At either edge or when the
// list fits, leave the native event untouched (including wheel bubbling).
export function horizontalWheelTarget(event,left,max,width,line=16){
  const {deltaX,deltaY,deltaMode,ctrlKey,shiftKey,altKey,metaKey}=event
  if(max<=0||!Number.isFinite(deltaY)||!deltaY||deltaX||ctrlKey||shiftKey||altKey||metaKey)return
  const scale=deltaMode===1?line:deltaMode===2?width:1
  const next=Math.max(0,Math.min(max,left+deltaY*scale))
  if(Math.abs(next-left)>1)return next
}
