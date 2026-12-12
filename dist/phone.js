// The heading is a drag surface. Scrolling the body never changes sheet size.
export function bindSheet(card,frame){
  const heading=card.querySelector('.city-heading');
  const sizes=['folded','half','full'];
  let start;
  const grip=document.createElement('button');
  grip.className='sheet-grip';
  grip.setAttribute('aria-label','Resize details');
  heading.prepend(grip);
  card.dataset.size='half';
  function resize(size){
    card.dataset.size=size;
    const button=card.querySelector('.city-details-toggle');
    button.setAttribute('aria-expanded',String(size!=='folded'));
    button.textContent=size==='folded'?'Show details':'Hide details';
    if(size!=='full')frame();
  }
  heading.onpointerdown=e=>{
    if(e.target.closest('.city-details-toggle')||!matchMedia('(max-width:700px)').matches)return;
    start=e.clientY;
    heading.setPointerCapture(e.pointerId);
  };
  heading.onpointercancel=()=>{start=undefined;};
  heading.onpointerup=e=>{
    if(start==null)return;
    const dy=start-e.clientY;
    start=undefined;
    if(Math.abs(dy)>22){
      const i=sizes.indexOf(card.dataset.size);
      resize(sizes[Math.max(0,Math.min(2,i+Math.sign(dy)))]);
    }else if(e.target===heading && e.clientY<heading.getBoundingClientRect().top+18)grip.click();
  };
  grip.onclick=()=>resize(card.dataset.size==='full'?'half':'full');
  card.querySelector('.city-details-toggle').onclick=()=>resize(card.dataset.size==='folded'?'half':'folded');
  return resize;
}
