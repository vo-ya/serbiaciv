// A layer failure leaves the terrain interactive. Retry only the named layer.
export function optionalLayer(label,load,refresh){
  let pending,failed=false,ready=false;
  const status=document.createElement('div');
  status.className='layer-status';
  function ensure(retry=false){
    if(ready)return Promise.resolve(true);
    if(failed&&!retry)return Promise.resolve(false);
    if(pending)return pending;
    failed=false;
    const timer=setTimeout(()=>{
      status.textContent=label+'…';
      document.querySelector('#layer-messages').append(status);
    },250);
    pending=load().then(()=>{
      ready=true;status.remove();refresh();return true;
    }).catch(error=>{
      console.warn(error);
      failed=true;
      status.textContent=label+' · ';
      const button=document.createElement('button');
      button.className='hud-button';button.textContent='Retry';
      button.onclick=()=>{status.remove();ensure(true);};
      status.append(button);document.querySelector('#layer-messages').append(status);
      return false;
    }).finally(()=>{clearTimeout(timer);pending=null;});
    return pending;
  }
  return ensure;
}
