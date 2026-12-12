import {placeName,translate} from './language.js';
// Point locations from https://download.geonames.org/export/dump/cities500.zip
// (CC BY 4.0), keyed by GeoNames ID.
// Labels follow https://publikacije.stat.gov.rs/G2022/pdfE/G202213049.pdf#page=24 .
// These places have no RZS municipal profile in the atlas.
export const kosovoCities = [
  {id:786714, name:'Priština', cyrillic:'Приштина', lon:21.16688, lat:42.67272},
  {id:786712, name:'Prizren', cyrillic:'Призрен', lon:20.73972, lat:42.21389},
  {id:787157, name:'Peć', cyrillic:'Пећ', lon:20.28828, lat:42.65913},
  {id:789225, name:'Kosovska Mitrovica', cyrillic:'Косовска Митровица', lon:20.86667, lat:42.88333},
  {id:791646, name:'Đakovica', cyrillic:'Ђаковица', lon:20.43083, lat:42.38028},
  {id:784759, name:'Uroševac', cyrillic:'Урошевац', lon:21.15528, lat:42.37056},
  {id:790674, name:'Gnjilane', cyrillic:'Гњилане', lon:21.46986, lat:42.46045}
].map(city => ({...city, kind:'city', hasStatistics:false}));

// Draw fixed-size location symbols at gazetteer coordinates. The atlas sizes
// its other city symbols by population, which is unavailable for these cities.
export function drawKosovoCities(ctx, projectToScreen, width, height, occupied, selected) {
  const visible = kosovoCities.map(place => {
    const [x,y] = projectToScreen(place.lon,place.lat);
    return {place,x,y};
  }).filter(({x,y}) => x>=0 && y>=0 && x<=width && y<=height);
  if (!visible.length) return [];
  const hits = [];
  ctx.save();
  ctx.font='600 12px Georgia';
  ctx.textAlign='left';
  ctx.textBaseline='middle';
  ctx.lineJoin='round';
  for (const {place,x,y} of visible) {
    const active=place===selected;
    ctx.fillStyle=active?'#a95737':'#795e43';
    ctx.strokeStyle='#fff2d6';
    ctx.lineWidth=active?2.5:1.5;
    ctx.beginPath();
    ctx.moveTo(x,y-5);ctx.lineTo(x+4.5,y);ctx.lineTo(x,y+5);ctx.lineTo(x-4.5,y);ctx.closePath();
    ctx.fill();ctx.stroke();
    occupied.push([x-5,y-6,10,12]);
  }
  const ordered=selected?[...visible].sort((a,b)=>Number(b.place===selected)-Number(a.place===selected)):visible;
  for (const {place,x,y} of ordered) {
    const w=Math.ceil(ctx.measureText(placeName(place.name)).width)+4;
    const positions=[[x+8,y-7],[x-w-8,y-7],[x-w/2,y-22],[x-w/2,y+8]];
    const box=positions.find(([bx,by])=>bx>=1 && by>=1 && bx+w<width && by+15<height &&
      !occupied.some(([ox,oy,ow,oh])=> bx<ox+ow+1 && bx+w+1>ox && by<oy+oh+1 && by+16>oy));
    if(!box)continue;
    const [bx,by]=box;
    ctx.lineWidth=3;ctx.strokeStyle='#f8f2df';ctx.fillStyle='#3d372d';
    ctx.strokeText(placeName(place.name),bx+2,by+7);ctx.fillText(placeName(place.name),bx+2,by+7);
    occupied.push([bx,by,w,15]);
    hits.push({place,x:bx,y:by,w,h:15});
  }
  ctx.restore();
  // Symbol hits take priority over adjacent labels.
  return hits.concat(visible.map(({place,x,y})=>({place,x:x-6,y:y-6,w:12,h:12})));
}
