// Selected 2022 census origin–destination figures supplied by RZS to N1
// and reproduced by eKapija. Mladenovac lies within the whole-city outline
// of Belgrade and is intentionally excluded from these inter-city links.
export const routeSource='https://ba.ekapija.com/sr/news/5648718/mirniji-zivot-i-niza-rata-za-stan-zasto-ljudi-sve-vise-biraju';
export const toBelgrade=new Map([
  ['Pančevo',10326],['Stara Pazova',5973],['Aranđelovac',2147],
  ['Valjevo',1425],['Inđija',1261],['Sremska Mitrovica',982]
]);

// Arcs are schematic. Bend the two near-collinear Srem origins apart.
export function drawCommuters(ctx,data,screen,project,markers,selectedRegion) {
  const centres=new Map(data.centres.map(p=>[p.name,p]));
  const point=p=>screen(...project(p.lon,p.lat));
  const target=centres.get('Belgrade');
  const [tx,ty]=point(target);
  ctx.save();
  ctx.lineCap='round';
  const circles=[];
  for(const [name,value] of toBelgrade){
    const origin=centres.get(name);
    const [x,y]=point(origin);
    const dx=tx-x,dy=ty-y;
    const length=Math.hypot(dx,dy);
    const bend=(name==='Inđija'?-1:1)*Math.min(0.28,70/length);
    const cx=x+dx/2-bend*dy,cy=y+dy/2+bend*dx;
    const selected=origin.region===selectedRegion;
    const width=1.4+value/2800;
    const colour=selected?'#943824':'#183550';
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(cx,cy,tx,ty);
    ctx.lineWidth=width+2;ctx.strokeStyle='#fff0cf';ctx.stroke();
    ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();
    if(length>34){
      // At t=.5 the quadratic tangent points in the endpoint direction.
      ctx.save();
      ctx.translate((x+2*cx+tx)/4,(y+2*cy+ty)/4);
      ctx.rotate(Math.atan2(dy,dx));
      ctx.beginPath();
      ctx.moveTo(6,0);ctx.lineTo(-4,5);ctx.lineTo(-4,-5);ctx.closePath();
      ctx.lineWidth=1;ctx.strokeStyle='#fff0cf';ctx.stroke();
      ctx.fillStyle=colour;ctx.fill();ctx.restore();
    }
    circles.push({x,y,colour,r:selected?6:4,origin,
      name:name+' → Belgrade · '+value.toLocaleString('en-GB')});
  }
  circles.push({x:tx,y:ty,colour:'#784523',r:6,origin:target,name:target.name});
  for(const {x,y,colour,r,origin,name} of circles){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    ctx.lineWidth=2;ctx.strokeStyle='#fff1cd';ctx.stroke();
    ctx.fillStyle=colour;ctx.fill();
    markers.push({x:x-7,y:y-7,w:14,h:14,place:{kind:'flow',name,origin:origin.region}});
  }
  ctx.restore();
}
