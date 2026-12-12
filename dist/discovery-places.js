import {placeName,translate} from './language.js';
import {drawFarmMarker} from './farm-resources.js';
import {drawParkMarker} from './natural-wonders.js';

export function drawDiscoveryPlaces(ctx,places,{screenPoint,width,height,scale,focused,occupied,markers,dedicated}){
  // Give a selected place first choice of screen space, then follow the source's
  // significance order. Keep true anchor coordinates for both drawing and hits.
  const list=focused?[focused,...places.filter(p=>p!==focused)]:places;
  ctx.save();
  ctx.font='600 12px Georgia';ctx.lineJoin='round';ctx.textAlign='left';
  const intersects=(x,y,w,h)=>occupied.some(([a,b,c,d])=>x<a+c && x+w>a && y<b+d && y+h>b);
  for(const p of list){
    const [x,y]=screenPoint(p);
    const park=p.kind==='park',size=park?(scale<3?33:50):(scale<3?10:14);
    const r=park?size/2:size, b=r+2;
    if(x<-r||y<-r||x>width+r||y>height+r)continue;
    if(p!==focused&&intersects(x-b,y-b,2*b,2*b))continue;
    if(park)drawParkMarker(ctx,p,x,y,size);else drawFarmMarker(ctx,p,x,y,size);
    occupied.push([x-b,y-b,2*b,2*b]);
    markers.push({x:x-b,y:y-b,w:2*b,h:2*b,place:p});
    if(!park && scale<2.3 && p!==focused)continue;
    if(!dedicated && scale<4)continue;
    const name=park?placeName(p.name):translate(p.shortLabel),w=ctx.measureText(name).width+6,bx=x-w/2,by=y+b;
    if(intersects(bx,by,w,16)||bx<0||bx+w>width)continue;
    ctx.lineWidth=3;ctx.strokeStyle='#fbf5df';ctx.fillStyle='#273e32';
    ctx.strokeText(name,bx+3,by+12);ctx.fillText(name,bx+3,by+12);
    occupied.push([bx,by,w,16]);markers.push({x:bx,y:by,w,h:16,place:p});
  }
  ctx.restore();
}
