import {translate} from './language.js';
import {offlineControls} from './offline.js';
import {municipalLenses} from './municipal-lenses.js?v=3f6f2e278e';
import {drawProvinces} from './provinces.js?v=17b0d4f604';

const labels={banners:'City banners',population:'Banner populations',roads:'Roads',rail:'Railways',
  boundaries:'Municipal outlines on terrain',rivers:'Rivers',decoration:'Trees and peaks',context:'Neighbouring cities and routes',
  accessible:'High contrast statistical colours'};
const storage='serbia-civ.layers.v1';
export const display={};
let saved={};
try{saved=JSON.parse(localStorage.getItem(storage))||{};}catch{}
for(const name in labels)display[name]=typeof saved[name]==='boolean'?saved[name]:!['boundaries','accessible'].includes(name);

const originals=new Map();
export function palette(){
  for(const m of Object.values(municipalLenses)){
    if(!originals.has(m))originals.set(m,m.colors);
    const colors=originals.get(m);
    m.colors=display.accessible?colors.map((_,i)=>['#fff4ba','#92d6bc','#41a4ad','#335887','#261249'][Math.round(i*4/(colors.length-1))]):colors;
  }
}
export function displayPanel(openModal,refresh){
  openModal('<h2>Map display</h2><div class="map-options">'+Object.entries(labels).map(([id,label])=>
    '<label><input type="checkbox" data-option="'+id+'" '+(display[id]?'checked':'')+'>'+label+'</label>').join('')+
    '</div><p>Zoom in to see minor routes and trees. The high contrast scale runs from light to dark. Grey means no data.</p><button class="hud-button" id="clean">Hide controls</button><section id="offline"></section>');
  offlineControls(document.querySelector('#offline'));
  document.querySelector('.map-options').onchange=e=>{
    display[e.target.dataset.option]=e.target.checked;
    try{localStorage.setItem(storage,JSON.stringify(display));}catch{}
    palette();refresh();
  };
  document.querySelector('#clean').onclick=()=>{
    document.querySelector('#modal').close();
    document.body.classList.add('clean');
    document.querySelector('#restore-ui').focus();
  };
}
export function rankSuffix(rows,id,p){
  if(municipalLenses[id]?.categorical || municipalLenses[id]?.regional)return '';
  const v=p.metrics[id];
  if(!Number.isFinite(v))return '';
  const valid=rows.filter(r=>Number.isFinite(r.metrics[id]));
  return ' · #'+(1+valid.filter(r=>r.metrics[id]>v).length)+' / '+valid.length;
}
// Both layers share one projection and camera. The clip is in screen pixels.
export function paintLayers(ctx,rows,cam,lens,other,cut,selected,hovered){
  drawProvinces(ctx,rows,cam.s,lens,selected);
  if(other){
    ctx.save();
    ctx.beginPath();
    ctx.rect((cut-cam.x)/cam.s,-cam.y/cam.s,ctx.canvas.width/cam.s,ctx.canvas.height/cam.s);
    ctx.clip();
    drawProvinces(ctx,rows,cam.s,other,selected);
    ctx.restore();
  }
  if(hovered){
    ctx.strokeStyle='#142739';ctx.lineWidth=4/cam.s;ctx.stroke(hovered.path);
    ctx.strokeStyle='#fff9cb';ctx.lineWidth=2/cam.s;ctx.stroke(hovered.path);
  }
}

// Approximate city centres, rounded from the geographic coordinates in each
// city's English Wikipedia infobox. Labels give context, not driving routes.
const neighbours=[['Szeged',20.145,46.255],['Osijek',18.6944,45.5556],['Timișoara',21.23,45.7597],
  ['Sofia',23.33,42.70],['Skopje',21.4317,41.9961],['Sarajevo',18.4131,43.8564]];
export function drawContext(ctx,xy,occupied,width,height){
  ctx.save();ctx.textAlign='left';ctx.font='italic 13px Georgia';ctx.lineWidth=3;
  ctx.fillStyle='#525d4d';ctx.strokeStyle='#f2efd9';
  for(const [city,lon,lat] of neighbours){
    const name=translate(city);
    const [x,y]=xy(lon,lat),w=ctx.measureText(name).width+10;
    if(x<4||y<10||x+w>width-4||y>height-60)continue;
    if(occupied.some(([a,b,c,d])=>a<x+w&&a+c>x-4&&b<y+9&&b+d>y-9))continue;
    ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.stroke();ctx.fill();
    ctx.strokeText(name,x+5,y+4);ctx.fillText(name,x+5,y+4);
    occupied.push([x-4,y-9,w+4,18]);
  }
  ctx.restore();
}
