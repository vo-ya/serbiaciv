import {metricColor,municipalLenses} from './municipal-lenses.js?v=3f6f2e278e';

export const hints={
  terrain:'Relief, rivers and towns',landcover:'Satellite land classes',elevation:'Metres above sea level',
  cities:'City and town seats',population:'Size by residents',density:'People per km²','city-detail':'Explore six cities',
  employment:'Jobs by workplace','salary-growth':'Change in net pay','employment-growth':'Change in employed residents',
  workplace:'Jobs vs working residents',manufacturing:'Factory job share',agriculture:'Skilled farm occupations',
  professionals:'Professional occupations',specialization:'Strongest industry cluster',farms:'Signature farm products',
  brutalism:'Concrete buildings',memorials:'Places of remembrance',museums:'Museum collections',industry:'Power plants and mines',heritage:'Monuments and sites',parks:'National parks',tourism:'Monthly overnight stays',
  census:'Residents by census',migration:'Internal net migration','population-change':'Growth and decline',
  'pay-history':'Monthly net pay','employment-history':'Employed residents'
};

export function previewMaps(container,data,{borders,cover,project}){
  const {left,top,right,bottom}=borders.bounds;
  // The outer stroke is split at the disputed border. Clip to the two
  // closed polygons so their individual paths don't cut across the preview.
  const outline=new Path2D();
  for(const country of data.countries.filter(c=>['Republic of Serbia','Kosovo'].includes(c.name))){
    for(const ring of country.geometry.coordinates){
      ring.forEach((pt,i)=>i?outline.lineTo(...project(...pt)):outline.moveTo(...project(...pt)));
      outline.closePath();
    }
  }
  for(const canvas of container.querySelectorAll('canvas')){
    const id=canvas.closest('button').dataset.lens;
    const ctx=canvas.getContext('2d'),scale=Math.min(72/(right-left),94/(bottom-top));
    ctx.setTransform(scale,0,0,scale,38-scale*(left+right)/2,49-scale*(top+bottom)/2);
    ctx.save();
    ctx.clip(outline,'evenodd');
    if(municipalLenses[id]){
      ctx.fillStyle='#bec1b8';ctx.fill(outline,'evenodd');
      for(const p of data.provinces){
        ctx.fillStyle=metricColor(id,p.metrics[id]);ctx.fill(p.path,'evenodd');
      }
    }else if(id==='elevation'){
      for(const p of data.previewElevation){
        ctx.fillStyle=p.color;ctx.fillRect(p.x-5,p.y-5,10,10);
      }
    }else{
      cover.paint(ctx,{scale},id!=='landcover',null,false);
      const points=data.galleries?.[id]?.venues||{cities:data.centres,population:data.centres,industry:data.industry,heritage:data.wonders,parks:data.parks,
        farms:data.farms,'city-detail':data.centres.filter(p=>data.previewCities.includes(p.name))}[id]||[];
      ctx.fillStyle='#4b221d';
      for(const p of points){
        const [x,y]=project(p.lon,p.lat);
        ctx.beginPath();ctx.arc(x,y,id==='population'?Math.sqrt(p.population)*.026:points.length>40?6:13,0,2*Math.PI);ctx.fill();
      }
    }
    ctx.restore();
    ctx.lineWidth=1.4/scale;ctx.strokeStyle='#d9bd86';ctx.stroke(borders.outer);
  }
}
