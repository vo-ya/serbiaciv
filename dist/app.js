import {territoryPaths,drawTerritory,statusExplanation,statusSources} from './territory.js';
import {mapDetail,placeCentres,prepareTransport,drawTransport} from './map-detail.js';
import {drawIcon,hasIcon} from './usaciv/icons.js';
import {municipalLenses,metricDetail,metricLabel,legendItems} from './municipal-lenses.js';
import {drawTerrainGlyphs} from './usaciv/render/art/terrain.js';
import {drawBanners} from './usaciv/render/banners.js';
import {drawCityTile} from './usaciv/render/art/city.js';
import {districtHexes,drawDistricts} from './city-plaques.js';
import {cityView,cityModel} from './city-view.js';
let artWorld, cityFocus=null, atlasCamera=null, selectedRegion=null;
import {loadLayers, drawProvinces, provinceForName} from './provinces.js';
import {makeGrid,hash01} from './vendor/hex.js';
const $=s=>document.querySelector(s), canvas=$('#map'), ctx=canvas.getContext('2d');
const fmt=n=>n==null?'Not available':new Intl.NumberFormat('en-GB').format(n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data,grid,W,H,dpr,cam={x:0,y:0,s:1},lens='terrain',selected=-1,markers=[],drag=null,dirty=false;
const project=(lon,lat)=>[(lon-18)*79.9,(46.5-lat)*111.2];
const screen=(x,y)=>[x*cam.s+cam.x,y*cam.s+cam.y];
const relief=e=>e<200?'Lowland':e<650?'Hills':e<1200?'Highlands':'Mountains';
function resize(){W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=W*dpr;canvas.height=H*dpr;if(cityFocus)frameCity(selected);else reset();}
function reset(){if(!data)return;const mobile=W<=600;cam.s=Math.min((W-(mobile?35:380))/(mobile?365:330),(H-(mobile?170:55))/470);cam.s=Math.max(.55,cam.s);cam.x=(mobile?W/2:W/2+125)-(mobile?235:220)*cam.s;cam.y=(mobile?105:15)-22*cam.s;requestDraw();}
function frameCity(cell) {
  const panelWidth = W <= 600 ? 0 : Math.min(420, W * .4);
  cam.s = Math.max(cam.s, W <= 600 ? 11 : 12);
  cam.x = (W-panelWidth)*.50 - grid.cx(cell)*cam.s;
  cam.y = H*(W <= 600 ? .27 : .46) - grid.cy(cell)*cam.s;
  requestDraw();
}

function closeDetail() {
  if (cityFocus && atlasCamera) cam = {...atlasCamera};
  atlasCamera = null;
  cityFocus = null;
  selected = -1;
  selectedRegion = null;
  $('#detail').hidden = true;
  $('#tooltip').hidden = true;
  history.replaceState(null, '', '#lens='+lens);
  requestDraw();
}

function requestDraw(){if(dirty)return;dirty=true;requestAnimationFrame(()=>{dirty=false;draw();});}
function hex(x,y,r){ctx.beginPath();for(let k=0;k<6;k++){const a=(60*k-30)*Math.PI/180;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();}
function pathGeo(g){const ps=g.type==='MultiPolygon'?g.coordinates:g.type==='Polygon'?[g.coordinates]:[];ctx.beginPath();for(const p of ps)for(const r of p){r.forEach((v,i)=>{const a=project(...v);i?ctx.lineTo(...a):ctx.moveTo(...a)});ctx.closePath();}}
function fillTerrain(c,i){let e=c.e,v=hash01(i,8);if(c.o===2)return `hsl(78,14%,${74+v*7}%)`;if(lens==='elevation'){const t=Math.min(1,e/1800);return `hsl(${105-75*t},${25+10*t}%,${73-27*t}%)`;}if(lens==='population')return `hsl(80,16%,${77-e/230+v*4}%)`;if(lens==='heritage')return `hsl(74,${18+v*7}%,${74-e/180+v*4}%)`;const shade=artWorld.shading[i];return e<180?`hsl(${70+v*12},${29+v*8}%,${65+v*6+shade}%)`:e<650?`hsl(${85+v*13},${20+v*7}%,${57+v*6+shade}%)`:`hsl(${74+v*15},${12+v*9}%,${56+v*6+shade}%)`;}
function draw(){if(!data)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#dce3cd';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(cam.x,cam.y);ctx.scale(cam.s,cam.s);const r=grid.R, detail=mapDetail(r*cam.s), visible=[];
if(data.adriatic){pathGeo(data.adriatic);ctx.fillStyle="#afccd0";ctx.fill();}for(let i=0;i<data.cells.length;i++){const x=grid.cx(i),y=grid.cy(i);if(x*cam.s+cam.x < -r*cam.s*2 || x*cam.s+cam.x > W+r*cam.s*2 || y*cam.s+cam.y < -r*cam.s*2 || y*cam.s+cam.y > H+r*cam.s*2)continue;const c=data.cells[i];if(!c.o)continue;hex(x,y,r+.04);ctx.fillStyle=fillTerrain(c,i);ctx.fill();ctx.strokeStyle=c.o===1?'#344c2820':'#7c8f6e10';ctx.lineWidth=.3;ctx.stroke();if(c.o===1)visible.push(i);}
if(['terrain','cities','heritage'].includes(lens)){
  // At national scale keep ridges legible and leave room between inked symbols.
  const radiusPx=r*cam.s;
  const stamps=detail.lod==='far' ? visible.filter(i=>hash01(i,31)<radiusPx/24) : visible;
  drawTerrainGlyphs(ctx,stamps,artWorld,{Rpx:radiusPx,s:cam.s,lod:detail.lod});
}
if(municipalLenses[lens])drawProvinces(ctx,data.provinces,cam.s,lens,selectedRegion);
for(const c of data.countries){
  if(c.name==='Kosovo'||c.name==='Republic of Serbia')continue;
  pathGeo(c.geometry);ctx.strokeStyle='#788567';ctx.lineWidth=Math.min(.55,1.3/cam.s);ctx.stroke();
}
drawTerritory(ctx,artWorld.borders,cam.s,Boolean(municipalLenses[lens])||lens==='population');
for(const river of data.rivers){ctx.beginPath();river.points.forEach((p,i)=>{const a=project(...p);i?ctx.lineTo(...a):ctx.moveTo(...a)});ctx.strokeStyle='#518e9b';ctx.lineWidth=/Danube|Dunav/.test(river.name)?Math.min(1.8,5/cam.s):Math.min(.8,2.5/cam.s);ctx.lineJoin='round';ctx.stroke();ctx.strokeStyle='#b8d8d0';ctx.lineWidth=Math.min(.3,.9/cam.s);ctx.stroke();}
if (['terrain','cities','industry'].includes(lens)) drawTransport(ctx,artWorld.routes,detail,cam.s);
if(selected>=0 && !municipalLenses[lens]){hex(grid.cx(selected),grid.cy(selected),r);ctx.fillStyle='#f9e3a443';ctx.fill();ctx.strokeStyle='#fff2b8';ctx.lineWidth=Math.min(1.2,2.8/cam.s);ctx.stroke();}
const cityLens = ['terrain','cities','population','elevation'].includes(lens);
const focusedPlace = cityFocus?.model.place;
const cities = focusedPlace ? [focusedPlace, ...data.centres.filter(c=>c.cell!==selected)] : data.centres;
const position = c => [grid.cx(c.cell),grid.cy(c.cell)];
if (cityLens) {
  if((lens==='cities'||lens==='terrain') && detail.lod!=='far'){
    for(const town of artWorld.townByCell.values()){
      if(town.rank<detail.settlementRank || (focusedPlace && town.cell===selected))continue;
      const x=grid.cx(town.cell),y=grid.cy(town.cell);
      const [sx,sy]=screen(x,y);
      if(sx < -60 || sy < -60 || sx > W+60 || sy > H+60)continue;
      drawCityTile(ctx,town,x,y,r,{s:cam.s,Rpx:r*cam.s,stateColor:[130,85,61]});
    }
  }
  for (const city of cities) {
    const focus = city === focusedPlace;
    const [x,y] = position(city);
    const [sx,sy]=screen(x,y);
    if(sx < -90 || sy < -90 || sx > W+90 || sy > H+90)continue;
    const radius = focus || city.kind==='town' ? r : r * 1.55;
    const tile = city.kind==='settlement' ? {...city,population:city.rank} : city;
    drawCityTile(ctx,tile,x,y,radius,{s:cam.s,Rpx:radius*cam.s,selected:focus,seed:focus?selected:city.cell,stateColor:[149,50,49]});
  }
}
ctx.restore();
if(lens==='population'){for(const p of data.centres){const [x,y]=screen(...position(p));const radius=Math.sqrt(p.population/Math.PI)*.035;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle='#b8934655';ctx.fill();ctx.strokeStyle='#8d7136';ctx.lineWidth=1.5;ctx.stroke();}}
ctx.font='italic 14px Georgia';ctx.fillStyle='#687b6060';ctx.textAlign='center';for(const [t,lo,la] of [['H U N G A R Y',19.9,46.32],['R O M A N I A',22.55,45.2],['B U L G A R I A',23,43.4],['B O S N I A',18.7,44.4],['M O N T E N E G R O',19.4,42.7],['N. MACEDONIA',21.8,41.95],['C R O A T I A',18.7,45.55]]){const a=screen(...project(lo,la));ctx.fillText(t,...a);}markers=[];
const [kx,ky]=screen(...project(20.89,42.58));
const statusVisible=kx>0 && kx<W && ky>10 && ky<H-15 && !cityFocus;
const statusBox={x:kx-62,y:ky-13,w:124,h:29};
if(statusVisible) {
  ctx.save();ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=3;
  ctx.strokeStyle='#f7f2df';ctx.fillStyle='#493c2e';
  ctx.font='600 13px Georgia';ctx.strokeText('Kosovo i Metohija',kx,ky);ctx.fillText('Kosovo i Metohija',kx,ky);
  ctx.font='600 10px system-ui';ctx.strokeText('Claimed by Serbia · disputed',kx,ky+13);ctx.fillText('Claimed by Serbia · disputed',kx,ky+13);
  ctx.restore();
}
$('#territory-key').hidden=!statusVisible;
const banners=cityLens ? drawBanners(ctx,{w:W,h:H,scale:cam.s,toScreen:screen},artWorld,{
  cities, selectedCity:focusedPlace, bannerFocus:focusedPlace,
  populationFloor:detail.bannerFloor,
  plaqueBounds:statusVisible ? [statusBox] : cityFocus?.layout.map(({cell})=>{
    const [x,y]=screen(grid.cx(cell),grid.cy(cell));
    const m=Math.min(30,grid.R*cam.s*.46);
    return {x:x-m,y:y-m,w:2*m,h:2*m};
  })
},null) : [];
const occupied=banners.map(({x,y,w,h})=>[x,y,w,h]);
if(statusVisible)occupied.push([statusBox.x,statusBox.y,statusBox.w,statusBox.h]);
if (!cityFocus && (lens==='terrain' || lens==='cities')) {
  // Smaller place names can sit beside a hex when a full population banner cannot fit.
  const labelled=new Set(banners.map(b=>b.city));
  let budget=Math.max(6,Math.floor(W*H/(detail.lod==='far'?72000:32000)));
  ctx.font='600 11px Georgia';ctx.textAlign='left';ctx.textBaseline='middle';
  for (const place of cities) {
    if(!budget)break;
    if(labelled.has(place))continue;
    const [x,y]=screen(...position(place)), w=Math.ceil(ctx.measureText(place.name).width)+5;
    if(x<0 || y<0 || x>W || y>H)continue;
    const pad=Math.max(6,Math.min(15,grid.R*cam.s*.6));
    const box=[[x+pad,y-7],[x-pad-w,y-7],[x-w/2,y+pad]].find(([bx,by])=>
      bx>=2 && bx+w<W-2 && by>=2 && by+14<H-2 &&
      !occupied.some(([ox,oy,ow,oh])=>bx<ox+ow+2 && bx+w+2>ox && by<oy+oh+2 && by+16>oy));
    if(!box)continue;
    const [bx,by]=box;
    ctx.lineWidth=3;ctx.strokeStyle='#f8f2df';ctx.fillStyle='#384938';
    ctx.strokeText(place.name,bx+2,by+7);ctx.fillText(place.name,bx+2,by+7);
    occupied.push([bx,by,w,14]);markers.push({x:bx,y:by,w,h:14,place});budget--;
  }
  ctx.textBaseline='alphabetic';
}
if((lens==='terrain'&&!cityFocus)||lens==='heritage')for(const c of data.wonders){let [x,y]=screen(...project(c.lon,c.lat));
 if(lens==='terrain' && (c.designation==='tentative' || occupied.some(([bx,by,bw,bh])=>x+8>bx && x-8<bx+bw && y>by && y-12<by+bh)))continue;
 ctx.font=lens==='heritage'?'22px Georgia':'bold 16px Georgia';ctx.fillStyle='#765c27';ctx.strokeStyle='#fff6d4';ctx.lineWidth=3;const glyph=c.designation==='tentative'?'△':'◇';ctx.strokeText(glyph,x,y);ctx.fillText(glyph,x,y);if(lens==='heritage' && cam.s>2.8){ctx.font='600 12px Georgia';ctx.strokeText(c.name,x,y+18);ctx.fillText(c.name,x,y+18);}markers.push({x:x-13,y:y-20,w:26,h:35,place:c});}
const showPlaces=(lens==='cities'||lens==='terrain') && !cityFocus;
const sites=lens==='industry'||(showPlaces && detail.resources) ? data.industry : [];
const settlements=showPlaces && detail.lod!=='far' ? data.otherSettlements : [];
for (const place of [...sites,...settlements]) {
  const town=place.kind==='settlement';
  if(town && place.rank<detail.settlementRank)continue;
  const tile=town ? artWorld.townByCell.get(place.cell) : null;
  const primaryTile=tile?.id===place.id;
  const [x,y]=primaryTile ? screen(grid.cx(place.cell),grid.cy(place.cell)) : screen(...project(place.lon,place.lat));
  if(x<0 || y<0 || x>W || y>H)continue;
  const size=detail.localLabels ? 19 : 15;
  if(!town){
    const fuel=place.fuel?.split(';')[0];
    const icon=place.kind==='mine' ? (place.commodity==='coal'?'r-coal_mine':'r-'+place.commodity)
      : 'r-'+({coal:'coal_plant',gas:'gas_plant'}[fuel]||fuel);
    drawIcon(ctx,hasIcon(icon)?icon:place.kind==='mine'?'i-mining':'i-utilities',x,y,size);
  }else if(!primaryTile){
    ctx.fillStyle='#624b34';ctx.beginPath();ctx.arc(x,y,2.2,0,2*Math.PI);ctx.fill();
  }
  const hit=town ? (primaryTile ? Math.min(17,Math.max(5,grid.R*cam.s*.45)):4) : size/2;
  markers.push({x:x-hit,y:y-hit,w:2*hit,h:2*hit,place});
  if (detail.localLabels || (lens==='industry' && detail.resources)) {
    ctx.font='12px Georgia';ctx.textAlign='center';
    const w=ctx.measureText(place.name).width+5,bx=x-w/2,by=y+hit+1;
    if(occupied.some(([ox,oy,ow,oh])=>bx<ox+ow && bx+w>ox && by<oy+oh && by+14>oy))continue;
    ctx.strokeStyle='#faf5da';ctx.fillStyle='#293e32';ctx.lineWidth=3;
    ctx.strokeText(place.name,x,by+11);ctx.fillText(place.name,x,by+11);
    occupied.push([bx,by,w,14]);
    markers.push({x:bx,y:by,w,h:14,place});
  }
}
if(['cities','terrain','population'].includes(lens))for(const city of cities){
 const [x,y]=screen(...position(city));const size=Math.max(6,grid.R*cam.s);
 markers.push({x:x-size,y:y-size,w:size*2,h:size*1.6,place:city});
}
for(const {x,y,w,h,city} of banners)markers.push({x,y,w,h,place:city});
if(cityFocus && !$('#detail').hidden && ['cities','terrain','population'].includes(lens)){
 drawDistricts(ctx,grid,cityFocus.layout,screen,cam.s,markers,occupied,cityFocus.activeDistrict);
}
const routeKey=$('#route-key');
const routeLayer=['terrain','cities','industry'].includes(lens) && !cityFocus;
routeKey.hidden=!routeLayer || !detail.roadRank;
routeKey.querySelector('.rail-key').hidden=!detail.railRank;
const distance=cam.s>4?10:50;
$('#scale').textContent=distance+' km';$('.scale-line').style.width=distance*cam.s+'px';}
function at(px,py){return grid.cellAt((px-cam.x)/cam.s,(py-cam.y)/cam.s);}
function showDetail(html){cityFocus=null;selectedRegion=null;$('#detail').innerHTML='<button class="close" aria-label="Close place details">×</button>'+html;$('#detail').hidden=false;$('#detail').scrollTop=0;$('#detail .close').onclick=closeDetail;}
function selectPlace(p,fly=true){
 if(p.kind==='settlement'){
   const centre=data.towns.find(t=>t.id===p.id) || data.cities.find(c=>c.name===p.name && Math.hypot(c.lon-p.lon,c.lat-p.lat)<.1);
   if(centre)p=centre;
 }
 if(p.kind==='district'){
   const card=document.getElementById('district-'+p.code);
   if(card && cityFocus){cityFocus.activeDistrict=p.code;card.scrollIntoView({block:'nearest'});card.focus({preventScroll:true});requestDraw();}return;
 }
 if(p.kind==='municipality'){
   if(!municipalLenses[lens])setLens('employment');
   if(fly){const [x,y]=project(p.lon,p.lat);cam.s=Math.max(3,cam.s);cam.x=W*.52-x*cam.s;cam.y=H*.43-y*cam.s;}
   showRegion(p);
   return;
 }
 if(p.kind==='local-unit'){
   setLens('employment');
   showDetail('<div class="tag">City municipality</div><h2>'+esc(p.name)+'</h2>'+municipalDetails(p)+'<small>The map shows the enclosing city boundary.</small>');
   const parent=provinceForName(data.provinces,p.parentCity||'');
   if(parent){const [x,y]=project(parent.lon,parent.lat);cam.x=W*.5-x*cam.s;cam.y=H*.4-y*cam.s;}
   requestDraw();return;
 }
 const municipality=p.region || provinceForName(data.provinces,p.name);
if(p.kind==='city'||p.kind==='town'||p.kind==='settlement'){
  const xy=project(p.lon,p.lat);
  const containing=data.provinces.find(r=>hitContext.isPointInPath(r.path,...xy,'evenodd'));
  const region=p.kind==='settlement' ? containing : municipality || containing;
  if(region?.sectorsList){
    if(!cityFocus) atlasCamera={...cam};
    if(!['cities','terrain','population'].includes(lens))setLens('cities');
    selected=p.cell ?? grid.cellAt(...xy);
    p.cell=selected;
    frameCity(selected);
    const model=cityModel(p,region,data.nationalJobs);
    const layout=districtHexes(grid,data.cells,selected,model.districts,artWorld.cityByCell);
    showDetail(cityView(model));
    cityFocus={model,layout,activeDistrict:null};
    const ranks=$('.citizen-ranks');
    if(ranks){
      const selectFigure=event=>{
        const button=event.target.closest('.citizen-slot');
        if(!button || ranks.dataset.family===button.dataset.family)return;
        ranks.dataset.family=button.dataset.family;
        for(const slot of ranks.children)slot.classList.toggle('chosen',slot.dataset.family===button.dataset.family);
        $('.citizen-readout').textContent=button.dataset.description;
      };
      ranks.onpointerover=selectFigure;ranks.onfocusin=selectFigure;ranks.onclick=selectFigure;
    }
    $('#detail .close').setAttribute('aria-label','Return to atlas');
    $('#detail .close').title='Return to atlas';
    for(const btn of document.querySelectorAll('[data-city-section]'))btn.onclick=()=>document.getElementById(btn.dataset.citySection)?.scrollIntoView({block:'start'});
    history.replaceState(null,'','#place='+encodeURIComponent(p.name)+'&kind='+p.kind+'&lens='+lens);
    requestDraw();return;
  }
}
if(['settlement','plant','mine'].includes(p.kind)){
  setLens(p.kind==='settlement'?'cities':'industry');
  const [x,y]=project(p.lon,p.lat);
  if(fly){cam.s=Math.max(3,cam.s);cam.x=W*.5-x*cam.s;cam.y=H*.43-y*cam.s;}
  selected=grid.cellAt(x,y);
  const info='<p>'+esc(p.description)+'</p>'+(p.kind==='settlement'&&municipality?municipalDetails(municipality):'')+'<a href="'+esc(p.url)+'" target="_blank" rel="noreferrer">Source record</a>';
  showDetail('<div class="tag">'+esc(p.kind)+'</div><h2>'+esc(p.name)+'</h2>'+info);
  history.replaceState(null,'','#place='+encodeURIComponent(p.name)+'&lens='+lens+'&kind='+p.kind);
  requestDraw();return;
}
if(p.kind==='wonder'&&lens!=='heritage')setLens('heritage');if(p.kind==='city'&&['heritage','industry','employment'].includes(lens))setLens('cities');const [x,y]=project(p.lon,p.lat);selected=grid.cellAt(x,y);if(fly){cam.s=Math.max(cam.s,2);cam.x=(W<600?W*.5:W*.53)-x*cam.s;cam.y=H*.38-y*cam.s;}showDetail(`<div class="tag">${p.kind==='wonder'?(p.designation==='tentative'?'UNESCO TENTATIVE LIST':'WORLD HERITAGE'):'CITY OF SERBIA'}</div><h2>${esc(p.name)}</h2>${p.kind==='wonder'?`<span class="pill">${esc(p.tag)}</span><p>${esc(p.description)}</p><a href="${p.url}" target="_blank" rel="noreferrer">Read the UNESCO record ↗</a>`:`<div class="value">${fmt(p.population)}</div><small>${esc(p.source)}</small><a class="source-link" href="${p.sourceUrl}" target="_blank" rel="noreferrer">View RZS source ↗</a><div class="population-bar"><i style="width:${p.men/p.population*100}%"></i></div><div class="sex-labels"><span>Men ${fmt(p.men)}</span><span>Women ${fmt(p.women)}</span></div><hr><div class="tag">THE LAND BENEATH THE CITY</div><p>${relief(data.cells[selected]?.e||0)} · ${fmt(data.cells[selected]?.e)} m at hex center</p>`}<hr><small>${p.lat.toFixed(3)}° N · ${p.lon.toFixed(3)}° E<br>Locations are points; statistics describe the source's geographic unit.</small>${p.kind==='city'&&municipality?municipalDetails(municipality):''}`);history.replaceState(null,'',`#place=${encodeURIComponent(p.name)}&lens=${lens}`);requestDraw();}
function showRegion(p){
  const metric=municipalLenses[lens];
  const city=data.centres.find(c=>c.region===p);
  const source=lens==='professionals'||lens==='agriculture'
    ? ['RZS census occupations','https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US']
    : lens==='density'?['RZS population estimate',p.populationSourceUrl]:['RZS registered employment',p.sourceUrl];
  const sourceLink=source[1] ? '<a class="source-link" target="_blank" rel="noreferrer" href="'+esc(source[1])+'">'+source[0]+'</a>' : '';
  showDetail('<div class="tag">Municipality · 2022</div><h2>'+esc(p.name)+'</h2>'+
    '<div class="metric-name">'+esc(metric.label)+'</div><strong class="municipal-value">'+esc(metricLabel(lens,p))+'</strong>'+
    '<p>'+esc(metricDetail(lens,p))+'</p>'+sourceLink+(city?'<button class="city-link">Open City View</button>':'')+municipalDetails(p));
  selectedRegion=p;
  if(city)$('.city-link').onclick=()=>selectPlace(city);
  history.replaceState(null,'','#'+new URLSearchParams({place:p.name,kind:p.kind,lens}));
  requestDraw();
}

const sectorNames = {
 A:'Agriculture, forestry and fishing', B:'Mining', C:'Manufacturing', D:'Electricity and gas',
 E:'Water and waste', F:'Construction', G:'Trade and vehicle repair', H:'Transport and storage',
 I:'Accommodation and food', J:'Information and communication', K:'Finance and insurance',
 L:'Real estate', M:'Professional and scientific services', N:'Administrative services',
 O:'Public administration', P:'Education', Q:'Health and social work', R:'Arts and recreation', S:'Other services'
};
function municipalDetails(p){
 const sectors = Object.entries(p.sectors||{}).filter(([,count])=>Number.isFinite(count)).sort((a,b)=>b[1]-a[1]);
 const national = data.nationalJobs;
 const strengths = sectors.filter(([,count])=>count>=p.sectorEmployment*.05).map(([code,count])=>({
   code, ratio:(count/p.sectorEmployment)/(national.sectors[code]/national.sectorEmployment)
 })).sort((a,b)=>b.ratio-a.ratio);
 const strength = strengths[0];
 const district = strength && strength.ratio>1 ? '<p><b>'+esc(sectorNames[strength.code])+' district</b><br>'+strength.ratio.toFixed(1)+'× the national share of classified employment.</p><small>Districts use the strongest relative specialization among sectors employing at least 5% of the local classified workforce.</small>' : '';
 const rows = sectors.map(([code,count])=>{
   const share=p.sectorEmployment?count/p.sectorEmployment*100:0;
   return '<tr><td>'+esc(sectorNames[code]||code)+'</td><td>'+fmt(count)+'</td><td>'+share.toFixed(1)+'%</td></tr>';
 }).join('');
 return '<hr><div class="tag">Municipal profile · 2022</div><p>Resident population · '+fmt(p.population)+'</p><p>Registered employment · '+fmt(p.employment)+'</p>'
   +district+(rows?'<p>Largest sector · <b>'+esc(sectorNames[sectors[0][0]])+'</b></p><details><summary>Workforce by industry</summary><table><thead><tr><th>Industry</th><th>Jobs</th><th>Share</th></tr></thead><tbody>'+rows+'</tbody></table><small>Shares use employment classified by industry. Separately registered farmers: '+fmt(p.registeredFarmers)+'.</small></details>':'')
   +'<small>RZS annual-average population and registered employment by workplace. Employment release uses preliminary figures.</small>'
   +(p.sourceUrl?'<p><a href="'+esc(p.sourceUrl)+'" target="_blank" rel="noreferrer">RZS employment</a> · <a href="'+esc(p.populationSourceUrl)+'" target="_blank" rel="noreferrer">RZS population</a></p>':'')
   +'<small>2017 boundaries · © OpenStreetMap contributors via geoBoundaries, ODbL.</small>';
}
const hitContext=document.createElement('canvas').getContext('2d');
function selectHex(i){if(i>=0 && municipalLenses[lens]){
 const region=data.provinces.find(p=>hitContext.isPointInPath(p.path,grid.cx(i),grid.cy(i),'evenodd'));
 if(region){selectPlace(region,false);return;}
}if(i<0)return;selected=i;const c=data.cells[i];showDetail(`<div class="tag">HEX ${i} · ${c.o===1?'SERBIA':c.o===2?'KOSOVO I METOHIJA · DISPUTED':'NEIGHBOURING TERRITORY'}</div><h2>${relief(c.e)}</h2><div class="value">${fmt(c.e)} <small style="display:inline;font-size:18px">m</small></div><p>Elevation sampled at the center of this 8 km corner-to-corner hex.</p><hr><small>Mapzen Terrain Tiles · zoom 7<br>Relief classes: lowland &lt;200 m; hills 200–649 m; highlands 650–1199 m; mountains ≥1200 m.<br>Trees and field patterns are illustrative.</small>${c.o===2?'<small>'+statusExplanation+' The 2022 RZS census did not cover this territory.</small>':''}`);requestDraw();}
function zoom(f,x=W/2,y=H/2){const ns=Math.max(.5,Math.min(21,cam.s*f));cam.x=x-(x-cam.x)*ns/cam.s;cam.y=y-(y-cam.y)*ns/cam.s;cam.s=ns;requestDraw();}
canvas.addEventListener('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.001),e.clientX-r.left,e.clientY-r.top);},{passive:false});
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:false};});
function regionAt(x,y){
  const px=(x-cam.x)/cam.s,py=(y-cam.y)/cam.s;
  return data.provinces.find(p=>hitContext.isPointInPath(p.path,px,py,'evenodd'));
}
canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)drag.moved=true;cam.x=drag.cx+dx;cam.y=drag.cy+dy;$('#tooltip').hidden=true;requestDraw();return;}const i=at(x,y),p=[...markers].reverse().find(m=>x>=m.x&&x<=m.x+m.w&&y>=m.y&&y<=m.y+m.h);const region=municipalLenses[lens]?regionAt(x,y):null;canvas.style.cursor=p||region?'pointer':'grab';if(i>=0||region){$('#tooltip').textContent=region?region.name+' · '+metricLabel(lens,region):p?p.place.name:`${relief(data.cells[i].e)} · ${fmt(data.cells[i].e)} m`;$('#tooltip').style.left=Math.min(W-180,x+15)+'px';$('#tooltip').style.top=Math.max(5,y-35)+'px';$('#tooltip').hidden=false;}});
canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,p=[...markers].reverse().find(m=>x>=m.x&&x<=m.x+m.w&&y>=m.y&&y<=m.y+m.h);if(municipalLenses[lens]){const region=regionAt(x,y);if(region)selectPlace(region,false);else selectHex(at(x,y));}else if(p)selectPlace(p.place,false);else selectHex(at(x,y));}drag=null;});canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('pointerleave',()=>$('#tooltip').hidden=true);
$('#zoom-in').onclick=()=>zoom(1.3);$('#zoom-out').onclick=()=>zoom(1/1.3);$('#reset').onclick=()=>{selectedRegion=null;cityFocus=null;$('#detail').hidden=true;selected=-1;history.replaceState(null,'','#lens='+lens);reset();};
const mapNotes = {
  terrain:'Select a city or town for its districts and workforce. Zoom in for smaller places and routes.', elevation:'Height above sea level at each hex centre.',
  cities:'Explore city and town seats. Zoom in for more names or search for any place.', industry:'Explore power stations and mineral resources.',
  heritage:'UNESCO properties and their mapped locations.', population:'Circle area represents the 2022 population of each city or municipality.'
};
function setLens(l){
  if(cityFocus && !['terrain','cities','population'].includes(l))closeDetail();
  lens=l;
  const urlState=new URLSearchParams(location.hash.slice(1));
  urlState.set('lens',l);history.replaceState(null,'','#'+urlState);
  for(const b of document.querySelectorAll('[data-lens]')){
    b.classList.toggle('active',b.dataset.lens===l);
    b.setAttribute('aria-pressed',String(b.dataset.lens===l));
  }
  $('#lens-select').value=l;
  $('#lens-note').textContent=municipalLenses[l]?.note ?? mapNotes[l];
  const legend=$('#legend-items');
  legend.parentElement.classList.toggle('metric-legend',Boolean(municipalLenses[l]));
  if(municipalLenses[l]){
    const metric=municipalLenses[l];
    $('#legend-title').textContent=(metric.label+' · '+metric.unit+' · 2022').toUpperCase();
    legend.innerHTML=legendItems(l);
  }else{
    const title={industry:'Industry',elevation:'Elevation · metres',heritage:'Cultural heritage',population:'Population · RZS 2022 estimate'};
    $('#legend-title').textContent=(title[l]||'Terrain').toUpperCase();
    const items={
      industry:'<span>Power stations by fuel</span><span>Mines by commodity</span>',
      population:'<span>○ Circle area = city or municipal population</span>',
      elevation:'<span>0 m</span><span class="elevation-ramp"></span><span>1,800+ m</span>',
      heritage:'<span>◇ Inscribed</span><span>△ Tentative</span>'
    };
    legend.innerHTML=items[l]||'<span><i style="background:#a7b978"></i>Lowlands</span><span><i style="background:#728c66"></i>Hills</span><span><i style="background:#a8a18a"></i>Mountains</span><span><i style="background:#74b3bd"></i>Rivers</span>';
  }
  requestDraw();
}
function switchLens(next){
  if(next===lens)return;
  const region=selectedRegion || cityFocus?.model.region;
  if(!$('#detail').hidden)closeDetail();
  setLens(next);
  if(region && municipalLenses[next])showRegion(region);
}
for(const button of document.querySelectorAll('[data-lens]')){
  const label=button.lastChild.textContent.trim();
  $('#lens-select').add(new Option(label,button.dataset.lens));
  button.setAttribute('aria-pressed',String(button.dataset.lens===lens));
  button.onclick=()=>switchLens(button.dataset.lens);
}
$('#lens-select').onchange=e=>switchLens(e.target.value);
const normalize=s=>s.toLowerCase().replaceAll('đ','dj').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
$('#search').oninput=()=>{if(!data)return;const q=normalize($('#search').value.trim()),out=$('#results');out.hidden=!q;if(!q)return;const matches=[...data.centres,...data.wonders,...data.otherSettlements,...data.industry,...data.profiles].filter(p=>normalize(p.name).includes(q)||(p.name==='Belgrade'&&'beograd београд'.includes(q)));out.innerHTML=matches.length?'':'<p>No matching places.</p>';if(matches.length>60){const note=document.createElement('p');note.textContent='Showing the first 60 results. Type more to narrow the list.';out.append(note);}
for(const p of matches.slice(0,60)){const b=document.createElement('button');b.textContent=`${p.kind==='wonder'?'◇':p.kind} ${p.name}`;b.onclick=()=>{selectPlace(p);out.hidden=true;$('#search').value='';};out.append(b);}};
$('#search').onkeydown=e=>{if(e.key==='Enter'&&!$('#results').hidden)$('#results button')?.click();if(e.key==='Escape')$('#results').hidden=true;};
const modal=$('#modal');$('#modal>.close').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
function openModal(html){$('#modal-body').innerHTML=html;modal.showModal();}
function sources(){openModal(`<div class="eyebrow">THE ATLAS, EXPLAINED</div><h2>Real places. A different perspective.</h2><p>Serbia Civ is an explorable, Civilization-inspired atlas. It draws on the MIT-licensed hex grid, terrain and city art, and City View components of <a href="https://karpathy.ai/usaciv/" target="_blank" rel="noreferrer">Andrej Karpathy’s USA Civ</a>. This is a first edition, not a full economic simulation.</p><p><a href="readme.html">Atlas guide and screenshots</a></p><h3>Where the data comes from</h3><p>Citizen figures use all eleven published occupation categories, including unknown occupations, from the <a href="https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US">RZS 2022 census occupation table</a>. The 28 city seats cover the RZS reporting area. The <a href="https://www.stat.gov.rs/en-us/oblasti/registar-prostornih-jedinica-i-gis/administrativno-teritorijalna-podela-i-nstj-nivoi-1-2-3/">official administrative register</a> lists 29 cities including Priština, outside this census coverage.</p><p>The map also shows the seats of all 117 municipalities in the RZS reporting area. Seat coordinates come from GeoNames. Roads and railways at closer zooms are generalized Natural Earth 1:10m routes.</p><p>Additional settlements from <a href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0). Municipal polygons from <a href="data/boundaries.geojson">geoBoundaries SRB ADM2, 2017</a>, © OpenStreetMap contributors, ODbL 1.0. Industry and municipal statistics link to their sources on each record.</p><div class="source-row"><a href="https://popis2022.stat.gov.rs/sr-Latn/popisni-podaci-eksel-tabele" target="_blank" rel="noreferrer">Republički zavod za statistiku — Census 2022</a><small>National total: 6,647,003 from the final 2022 census. All 28 city populations use the separate RZS 2022 annual-average estimates (release G20231179, Table 4). These describe administrative city areas including surrounding settlements; they are not census settlement counts.</small><a href="https://publikacije.stat.gov.rs/G2023/HtmlE/G20231179.html" target="_blank" rel="noreferrer">City estimates: RZS Table 4 ↗</a></div><div class="source-row"><a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth · public domain</a><small>1:10m country boundaries, rivers and seven city locations. Eighteen locations are curated approximations. The seats of Pančevo, Loznica and Prokuplje come from GeoNames.</small></div><div class="source-row"><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Mapzen Terrain Tiles · open elevation data</a><small>Terrarium tiles at zoom 7. Each hex uses a single raster pixel at its center, approximately 0.9 km resolution here. Elevation is not a hex mean. Contains SRTM and other open terrain sources; see the linked dataset’s attribution.</small></div><div class="source-row"><a href="https://whc.unesco.org/en/statesparties/rs" target="_blank" rel="noreferrer">UNESCO World Heritage Centre</a><small>Component records link to their UNESCO property. Each designation appears on its place card.</small></div><div class="source-row"><a href="https://ec.europa.eu/eurostat/databrowser/view/nama_10_gdp/default/table?lang=en" target="_blank" rel="noreferrer">Eurostat · national accounts</a><small>GDP at current prices and real annual growth: nama_10_gdp. GDP per person: nama_10_pc. Serbia (RS), 2022–2025; 2024 and 2025 flagged provisional in this snapshot. Retrieved 11 December 2026. National figures are not allocated to cities or hexes.</small></div><h3>How to read this world</h3><p>The grid uses 4 km radius hexes and a local equirectangular approximation. Terrain classes follow elevation thresholds. Forests, fields, buildings and mountains are decorative symbols; they do not measure land cover, agriculture or building footprints. No GDP, employment or resource yields have been invented.</p><p>${statusExplanation} The map traces the extent claimed by Serbia and marks the shared boundary with dashes. RZS did not conduct the 2022 census in Kosovo. ${statusSources}</p><p>Drag to pan, scroll or use +/− to zoom, and select a city or hex. Search and the Explorer also provide keyboard access. Press / to search and Escape to close panels.</p><small>Dataset assembled 11 December 2026 · <a href="vendor/LICENSE">Original code license</a></small>`);}
$('#territory-key').onclick=()=>openModal('<div class="eyebrow">BOUNDARIES</div><h2>Kosovo i Metohija</h2><p>'+statusExplanation+'</p><p>The solid outer line follows the territory claimed by Serbia. The dashed line marks the disputed boundary. RZS municipal statistics cover the area surveyed in the 2022 census.</p><p>'+statusSources+'</p>');
$('#about').onclick=sources;$('#coverage').onclick=sources;
function explorer(){if(!data)return;openModal('<div class="eyebrow">THE EXPLORER</div><h2>Get to know Serbia.</h2><p>Select a place to locate it on the map. City and town population figures cover the whole administrative area, including surrounding settlements. RZS annual-average estimates, 2022; these are not census counts.</p><label>Show <select id="explorer-type"><option value="centres">Cities and towns · population</option><option value="cities">Administrative cities only</option><option value="settlements">Settlement gazetteer</option><option value="profiles">Municipalities · employment</option><option value="plants">Power stations · mapped MW</option><option value="mines">Mines · commodity</option><option value="wonders">Cultural wonders</option></select></label> <label>Sort <select id="explorer-sort"><option value="pop">Population</option><option value="name">Name</option><option value="elevation">Elevation</option></select></label><div id="explorer-table"></div>');const render=()=>{const type=$('#explorer-type').value,sort=$('#explorer-sort').value,places=[...data[type]];const primary=$('#explorer-sort option[value=pop]');primary.textContent=({plants:'Mapped output',mines:'Commodity',profiles:'Employment',cities:'Population',centres:'Population',settlements:'Gazetteer rank',wonders:'Designation'})[type];const elev=p=>{if(!Number.isFinite(p.lon))return null;const a=project(p.lon,p.lat);return data.cells[grid.cellAt(...a)]?.e||0;};places.sort(sort==='name'?(a,b)=>a.name.localeCompare(b.name):sort==='elevation'?(a,b)=>elev(b)-elev(a):(a,b)=>type==='mines'?(a.commodity||'').localeCompare(b.commodity||''):type==='wonders'?a.tag.localeCompare(b.tag):(b.employment||b.capacityMW||b.population||b.rank||0)-(a.employment||a.capacityMW||a.population||a.rank||0));$('#explorer-table').innerHTML=`<table><thead><tr><th>PLACE</th><th>${(type==='cities'||type==='centres')?'ESTIMATE · 2022':type==='profiles'?'EMPLOYMENT':type==='plants'?'OUTPUT · MW':type==='mines'?'COMMODITY':'TYPE'}</th><th>HEX ELEV.</th></tr></thead><tbody>${places.map((p,i)=>`<tr><td><button data-place="${i}">${esc(p.name)}</button></td><td>${(type==='cities'||type==='centres')?fmt(p.population):type==='profiles'?fmt(p.employment):type==='plants'?fmt(p.capacityMW):type==='mines'?esc(p.commodity||'Unspecified'):esc(p.tag||p.kind)}</td><td>${elev(p)==null?'—':fmt(elev(p))+' m'}</td></tr>`).join('')}</tbody></table>`;document.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{modal.close();selectPlace(places[Number(b.dataset.place)]);});};$('#explorer-type').onchange=render;$('#explorer-sort').onchange=render;render();}
$('#explorer').onclick=explorer;
$('#economy').onclick=()=>{
 if(!data?.economy)return;
 const series=data.economy.series,years=series.gdp.records.map(r=>r.year);
 openModal('<div class="eyebrow">THE ECONOMY ADVISOR · EUROSTAT</div><h2>The nation’s gold yield.</h2><p>In Civilization, gold represents economic output. Here, it is Serbia’s real-world GDP. These are national accounts, not city or hex estimates.</p><label for="economy-year">Year </label><select id="economy-year">'+years.map(y=>`<option value="${y}">${y}</option>`).join('')+'</select><div id="economy-content"></div>');
 const render=()=>{const year=Number($('#economy-year').value),get=n=>series[n].records.find(r=>r.year===year),g=get('gdp'),growth=get('growth'),pc=get('per-capita');
 $('#economy-content').innerHTML=`<div class="economy-metrics"><div><small>GOLD · GDP</small><strong>€${(g.value/1000).toFixed(2)}bn</strong><span>Current market prices${g.status?' · '+esc(g.status):''}</span></div><div><small>GDP PER PERSON</small><strong>€${fmt(pc.value)}</strong><span>Current prices${pc.status?' · '+esc(pc.status):''}</span></div><div><small>REAL GDP GROWTH</small><strong>${growth.value>0?'+':''}${growth.value.toFixed(1)}%</strong><span>Volume change vs prior year${growth.status?' · '+esc(growth.status):''}</span></div></div><h3>Economic output, 2022–2025</h3><p class="chart-note">GDP at current prices · billion euro. Changes include price effects; use real GDP growth above for inflation-adjusted change.</p><div class="gdp-chart" role="img" aria-label="GDP in billion euro: ${series.gdp.records.map(r=>r.year+': '+(r.value/1000).toFixed(2)+(r.status?' provisional':'')).join('; ')}">${series.gdp.records.map(r=>`<div><b>€${(r.value/1000).toFixed(1)}bn${r.flag?'*':''}</b><i style="height:${r.value/Math.max(...series.gdp.records.map(x=>x.value))*120}px;${r.year===year?'background:#a68a4c':''}"></i><span>${r.year}</span></div>`).join('')}</div><p class="chart-note">* Provisional. Data snapshot retrieved ${data.economy.retrieved}; Eurostat updated these series ${series.gdp.updated.slice(0,10)}.</p><div class="source-row"><a href="${series.gdp.url}" target="_blank" rel="noreferrer">Eurostat: GDP and real growth ↗</a><small>nama_10_gdp · RS · B1GQ · CP_MEUR / CLV_PCH_PRE</small></div><div class="source-row"><a href="${series['per-capita'].url}" target="_blank" rel="noreferrer">Eurostat: GDP per person ↗</a><small>nama_10_pc · RS · B1GQ · CP_EUR_HAB</small></div>`;};
 $('#economy-year').value=String(years.at(-1));$('#economy-year').onchange=render;render();
};
window.addEventListener('keydown',e=>{if(e.key==='Escape' && !modal.open){closeDetail();$('#results').hidden=true;}if(e.key==='/'&&!modal.open&&document.activeElement.tagName!=='INPUT'){e.preventDefault();$('#search').focus();}if(document.activeElement===canvas){if(e.key==='+'||e.key==='=')zoom(1.2);if(e.key==='-')zoom(1/1.2);const dir={ArrowLeft:[30,0],ArrowRight:[-30,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.key];if(dir){e.preventDefault();cam.x+=dir[0];cam.y+=dir[1];requestDraw();}}});
try{const response=await fetch('data/atlas.json');if(!response.ok)throw Error(`Data request failed (${response.status})`);data=await response.json();await loadLayers(data,project);grid=makeGrid(data.grid);
const cityByCell=placeCentres(data.centres,grid,data.cells,project);
for(const city of data.centres){
 city.capital=city.name==='Belgrade';
 if(city.kind==='city')city.id='city-'+city.name;
 const region=city.region || provinceForName(data.provinces,city.name);
 city.region=region;
 if(region?.sectorsList){
   const top=cityModel(city,region,data.nationalJobs).districts[0];
   if(top)city.specialization={key:top.code,icon:top.icon,bg:top.color,lq:top.lq};
 }

}
// At detailed zoom the largest gazetteer place in each unoccupied hex supplies its town art.
const townByCell=new Map();
for(const p of data.otherSettlements){
  p.cell=grid.cellAt(...project(p.lon,p.lat));
  if(p.cell<0 || data.cells[p.cell].o!==1 || cityByCell.has(p.cell))continue;
  if(!townByCell.has(p.cell)||townByCell.get(p.cell).rank<p.rank)townByCell.set(p.cell,{...p,population:p.rank});
}
// Lighting from the northwest follows the sampled relief in each hex's neighbours.
const shading=data.cells.map((c,i)=>{
  const height=d=>data.cells[grid.neighbour(i,d)]?.e ?? c.e;
  return Math.max(-10,Math.min(10,(height(1)-height(4))/42));
});
artWorld={grid,borders:territoryPaths(data.countries,project),cityByCell,townByCell,routes:prepareTransport(data.transport,project),shading,stateColor:[[64,92,77]],water:data.cells.map(c=>Number(c.e<0)),cover:data.cells.map((c,i)=>cityByCell.has(i)||townByCell.has(i)?9:c.e<180?7:c.e<900?3:5),
 relief:data.cells.map(c=>c.e<200?0:c.e<650?1:c.e<1400?2:3),raw:{owner:data.cells.map(c=>c.o===1?0:-2),elev:data.cells.map(c=>c.e)}};
$('#loading').remove();resize();const params=new URLSearchParams(location.hash.slice(1));if(Object.hasOwn(mapNotes,params.get('lens')) || Object.hasOwn(municipalLenses,params.get('lens')))setLens(params.get('lens'));const place=[...data.centres,...data.wonders,...data.settlements,...data.industry,...data.profiles].find(p=>params.has('place') && normalize(p.name)===normalize(params.get('place'))&&(!params.get('kind')||p.kind===params.get('kind')));if(place){
  const municipality=municipalLenses[lens] && place.region;
  selectPlace(municipality || place);
}window.addEventListener('resize',resize);}catch(e){($('#loading')||$('#detail')).textContent='The atlas could not load. Please refresh to try again.';console.error(e);}
