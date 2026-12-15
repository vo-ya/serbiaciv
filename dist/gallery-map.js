import {placeName} from './language.js';

// At overview scale, one frame represents a city. Spread neighbouring frames
// in screen space, retaining a fine line to the original location.
export function drawGalleryMap(ctx,groups,{point,image,label,width,height,markers,occupied,detail}){
  ctx.save();
  ctx.fillStyle='rgba(28,35,39,.19)';
  ctx.fillRect(0,0,width,height);
  const size=detail?46:width<600?26:34,half=size/2;
  const frames=[];
  for(const group of groups){
    const {place}=group;
    const [ax,ay]=point(place);
    if(ax < -80 || ax>width+80 || ay < -80 || ay>height+80)continue;
    let x=ax,y=ay;
    for(let i=0;i<48;i++){
      if(!frames.some(f=>Math.abs(f.x-x)<size+5&&Math.abs(f.y-y)<size+5))break;
      const a=i*Math.PI/4,r=(1+Math.floor(i/8))*(size+6);
      x=ax+Math.cos(a)*r;y=ay+Math.sin(a)*r;
    }
    if(x!==ax||y!==ay){
      ctx.strokeStyle='#302319';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(x,y);ctx.stroke();
      ctx.fillStyle='#ffdd92';ctx.beginPath();ctx.arc(ax,ay,3,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    frames.push({...group,x:Math.round(x),y:Math.round(y)});
  }
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const {x,y,place,image:id,museums} of frames){
    const left=x-half,top=y-half;
    ctx.shadowColor='#17130d';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
    ctx.fillStyle='#101923';ctx.fillRect(left-2,top-2,size+4,size+4);
    ctx.shadowBlur=ctx.shadowOffsetY=0;
    ctx.lineWidth=2;ctx.strokeStyle='#f3cf83';ctx.strokeRect(left,top,size,size);
    const img=image(id);
    if(img.naturalWidth){
      const m=Math.min(img.naturalWidth,img.naturalHeight);
      ctx.drawImage(img,(img.naturalWidth-m)/2,(img.naturalHeight-m)/2,m,m,left+2,top+2,size-4,size-4);
    }
    if(museums.size>1){
      ctx.fillStyle='#192a39';ctx.beginPath();ctx.arc(x+half-1,top+1,9,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff1be';ctx.font='bold 11px system-ui';ctx.fillText(museums.size,x+half-1,top+1);
    }
    markers.push({x:left-2,y:top-2,w:size+4,h:size+4,place});
    occupied.push([left-4,top-5,size+10,size+9]);
  }
  ctx.font='bold 12px Georgia';
  for(const {x,y,place} of frames){
    const text=detail?label(place):placeName(place.city);
    const w=Math.ceil(ctx.measureText(text).width)+12,h=18;
    for(const [bx,by] of [[x-w/2,y+half+5],[x-w/2,y-half-5-h],[x+half+6,y-h/2],[x-half-6-w,y-h/2]]){
      if(bx<2||by<2||bx+w>width-2||by+h>height-2)continue;
      if(occupied.some(([ox,oy,ow,oh])=>bx<ox+ow&&bx+w>ox&&by<oy+oh&&by+h>oy))continue;
      ctx.fillStyle='#13202df0';ctx.fillRect(bx,by,w,h);
      ctx.fillStyle='#fff0c8';ctx.fillText(text,bx+w/2,by+h/2+1);
      occupied.push([bx,by,w,h]);markers.push({x:bx,y:by,w,h,place});break;
    }
  }
  ctx.restore();
}
