// A single selection can close a previous card, change the lens and open the
// new card in one event. Give the whole action one browser history entry.
let active=false,transaction=false;
const route=hash=>{
  const p=new URLSearchParams(hash.slice(1));
  return ['lens','area','place','kind','id','advisor','tab','compare','grid'].map(k=>p.get(k)).join('|');
};
export function navigate(hash){
  if(hash===location.hash)return;
  if(active&&!transaction&&route(hash)!==route(location.hash)){
    history.pushState(null,'',hash);
    transaction=true;
    queueMicrotask(()=>transaction=false);
  }else history.replaceState(null,'',hash);
}
export function startHistory(){
  active=true;
  window.addEventListener('hashchange',()=>location.reload());
}

export function saveCamera(state,cam,w,h){
  state.set('camera',[(w/2-cam.x)/cam.s,(h/2-cam.y)/cam.s,cam.s].map(v=>+v.toFixed(4)).join(','));
}
export function restoreCamera(state,cam,w,h){
  const [x,y,s]=(state.get('camera')||'').split(',').map(Number);
  if(![x,y,s].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(y))>10000||s<=0||s>32)return;
  Object.assign(cam,{s,x:w/2-x*s,y:h/2-y*s});
}
