// Interpolate only the displayed camera. Rapid zoom clicks accumulate on the
// target camera, and grabbing the map interrupts at the current frame.
export function cameraMotion(){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let start,from;
  function value(target){
    if(!from)return target;
    const t=Math.min(1,(performance.now()-start)/330);
    if(t===1||reduced.matches){from=null;return target;}
    const f=1-(1-t)**3;
    return {x:from.x+(target.x-from.x)*f,y:from.y+(target.y-from.y)*f,s:from.s+(target.s-from.s)*f};
  }
  return {
    value,
    begin(cam){from={...value(cam)};start=performance.now();},
    cancel(cam){Object.assign(cam,value(cam));from=null;},
    fade(canvas){if(!reduced.matches)canvas.animate([{opacity:.58},{opacity:1}],{duration:220});}
  };
}
