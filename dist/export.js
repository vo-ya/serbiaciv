import {translate} from './language.js';
export function downloadView(map,title,source,model,metrics,{centre,split}={}){
  const card=Boolean(model);
  const canvas=document.createElement('canvas'),w=canvas.width=1440;
  const height=card?620:Math.round(w*map.height/map.width);
  canvas.height=height+236;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#142232';ctx.fillRect(0,0,w,canvas.height);
  ctx.fillStyle='#e5c78a';ctx.font='bold 30px Georgia';
  ctx.fillText('S E R B I A   C I V',46,53);
  ctx.fillStyle='#fff4d4';ctx.font='52px Georgia';
  ctx.fillText(title.split('  /  ').map(translate).join('  /  '),44,120,1350);
  if(card){
    const p=model.region;
    const crop=Math.min(map.width,map.height);
    const ratio=map.width/map.clientWidth;
    const [x,y]=centre.map((n,i)=>Math.max(0,Math.min((i?map.height:map.width)-crop,n*ratio-crop/2)));
    ctx.drawImage(map,x,y,crop,crop,0,151,height,height);
    const rows=[['Residents · 2022 estimate',p.population],['Registered jobs · 2022',p.employment],
      ['Net pay · RSD per month · 2025',p.annual?.net.at(-1)],['Employed residents · 2025',p.annual?.employed.at(-1)]];
    for(const [i,[label,n]] of rows.entries()){
      ctx.font='28px system-ui';ctx.fillStyle='#d6cdbb';ctx.fillText(translate(label),685,230+i*145);
      ctx.font='bold 54px Georgia';ctx.fillStyle='#f8dda4';ctx.fillText(n?.toLocaleString('en-GB')??'—',685,295+i*145);
    }
  }else ctx.drawImage(map,0,151,w,height);
  ctx.fillStyle='#e5c78a';ctx.font='24px system-ui';
  ctx.fillText(source,45,canvas.height-26,1350);
  if(!card&&metrics.length){
    if(metrics.length===2){
      ctx.fillStyle='#fff';ctx.fillRect(w*split/100-2,151,4,height);
    }
    const step=w/metrics.length;
    for(const [i,m] of metrics.entries()){
      const x=i*step;
      ctx.fillStyle='#142232e6';ctx.fillRect(x,151,step,65);
      ctx.font='20px system-ui';
      m.colors.forEach((color,j)=>{
        const dx=x+15+j*(step-30)/m.colors.length;
        ctx.fillStyle=color;ctx.fillRect(dx,162,(step-30)/m.colors.length,12);
        ctx.fillStyle='#fff';ctx.fillText(translate(m.bins[j]),dx,201,(step-40)/m.colors.length);
      });
    }
  }
  canvas.toBlob(blob=>{
    if(!blob)return;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='Serbia-Civ-'+title.replace(/[^\p{L}\d]+/gu,'-')+'.png';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
}
