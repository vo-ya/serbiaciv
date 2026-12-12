import {initLanguage,registerPlaces,placeName,translate} from './language.js';
import {discover} from './discover.js';
import {setupTimeline,timelineState,timelineControls,timelineLenses,timelinePeriod,timelineDetails} from './timeline.js';
import {drawCommuters,bindProfile,bindFlows,openRankings} from './profiles.js';
import {navigate,startHistory,restoreCamera,saveCamera} from './navigation.js';
import {downloadView} from './export.js';
import {previewMaps} from './lens-preview.js';
import {cameraMotion} from './camera.js';
const motion=cameraMotion();
import {landmarks} from './landmarks.js';
import {display,displayPanel,palette,rankSuffix,paintLayers,drawContext} from './map-display.js';
let hovered=null,other='',split=50;
import {normalize,bindSearch} from './search.js';
import {bindSheet} from './phone.js';
import {bindMapPointers,zoomCamera} from './map-gestures.js?v=93dbb8ba12';
import {createAtlasMenu} from './atlas-menu.js?v=7720836fed';
import {createOverview} from './overview-map.js?v=e8ccde47ce';
import {loadFarmResources,farmCategories,farmDetails} from './farm-resources.js';
import {naturalWonders,parkDetails} from './natural-wonders.js';
import {drawDiscoveryPlaces} from './discovery-places.js';
import {mountGrowthExplorer} from './growth-explorer.js?v=abd6ff8cdf';
import {growthKeys,setGrowthPeriod,loadEconomicGeography,growthDetail,workplaceDetails} from './economic-geography.js?v=baa9c5d8c3';
let tourism;
import {openEconomy} from './economy.js?v=d42f04976a';
import {kosovoCities,drawKosovoCities} from './kosovo-cities.js';
import {loadLandCover} from './land-cover.js?v=acb2fc090c';
import {territoryPaths,drawTerritory,statusExplanation,statusSources} from './territory.js?v=47cd5ae719';
import {mapDetail,placeCentres,prepareTransport,drawTransport} from './map-detail.js';
import {drawIcon,hasIcon} from './usaciv/icons.js';
import {municipalLenses,metricDetail,metricLabel,legendItems} from './municipal-lenses.js?v=3f6f2e278e';
import {drawMappedTree} from './usaciv/render/art/terrain.js?v=07dbc195d9';
import {drawBanners} from './usaciv/render/banners.js';
import {drawCityTile} from './usaciv/render/art/city.js';
import {districtHexes,drawDistricts} from './city-plaques.js';
import {cityAreas,geoCensus,estimateSource,loadCityDetail,fitExtent,gridLegend,prepareGrid,drawGridCells,gridReading,drawCityBoundaries,drawLocalPlaces,cityDetailLegend,localCard,boundaryCredit} from './city-detail.js?v=d93afac550';
import {cityView,cityModel,citizenRow} from './city-view.js?v=cacb8f0253';
let selectedLocation=null, overview;
let growthExplorer=null,highlightedIds=null,highlightedId=null;
let farmCategory='all',tourMonth=1,tourGroup='total',tourPending=null,tourError=false;
const months=Array.from({length:12},(_,i)=>new Intl.DateTimeFormat('en-GB',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2025,i,1))));
let landCover, coverFocus=null, artWorld, cityFocus=null, atlasCamera=null, selectedRegion=null;
import {loadLayers, provinceForName} from './provinces.js?v=17b0d4f604';
import {makeGrid} from './vendor/hex.js';
const $=s=>document.querySelector(s), canvas=$('#map'), ctx=canvas.getContext('2d');
const fmt=n=>n==null?'Not available':new Intl.NumberFormat('en-GB').format(n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cityDetail,localCity='Belgrade';
let gridMode='settlements',activeCell=null;
const gridLayers=new Map(),gridLoads=new Map(),gridErrors=new Map();
function displayedGrid(){
  if(lens!=='city-detail'||localCity!=='Novi Sad')return null;
  if(gridLayers.has(gridMode))return gridMode;
  if(gridMode==='census'&&gridErrors.has('census')&&gridLayers.has('estimate'))return 'estimate';
  return null;
}
let data,grid,W,H,dpr,cam={x:0,y:0,s:1},lens='terrain',selected=-1,markers=[],dirty=false;
const project=(lon,lat)=>[(lon-18)*79.9,(46.5-lat)*111.2];
const screen=(x,y)=>[x*cam.s+cam.x,y*cam.s+cam.y];
const relief=e=>e<200?'Lowland':e<650?'Hills':e<1200?'Highlands':'Mountains';
function resize(){W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=W*dpr;canvas.height=H*dpr;if(lens==='city-detail' && cityDetail)frameLocal(selectedLocation);else if(cityFocus)frameCity(selected);else if(coverFocus)focusCover(coverFocus);else reset();}
function reset(){
  if(!artWorld)return;
  const mobile=W<=600,b=artWorld.borders.bounds;
  const explorerOpen=!$('#growth-explorer').hidden, drawer=explorerOpen&&W<=700;
  const left=drawer?12:explorerOpen?Math.min(450,W*.46):mobile?12:26,right=mobile?12:26;
  const top=mobile?15:19,bottom=drawer?H*.48+60:mobile?74:64;
  const width=Math.max(1,W-left-right),height=Math.max(1,H-top-bottom);
  cam.s=Math.min(width/(b.right-b.left),height/(b.bottom-b.top));
  cam.x=left+width/2-(b.left+b.right)*cam.s/2;
  cam.y=top+height/2-(b.top+b.bottom)*cam.s/2;
  requestDraw();
}
function frameCity(cell) {
  const panelWidth = W <= 700 ? 0 : Math.min(420, W * .4);
  const compact=W<=700;
  const available=compact?($('#detail').hidden?H*.4:$('#detail').getBoundingClientRect().top-canvas.getBoundingClientRect().top):H*.92;
  const cells=cityFocus?.layout.map(l=>l.cell)||[];
  const span=(get)=>Math.max(1,...cells.map(i=>Math.abs(get(i)-get(cell))));
  cam.s=compact?Math.max(4,Math.min(12,(W/2-56)/span(i=>grid.cx(i)),(available/2-36)/span(i=>grid.cy(i)))):12;
  cam.x = (W-panelWidth)*.50 - grid.cx(cell)*cam.s;
  cam.y = available*.5 - grid.cy(cell)*cam.s;
  requestDraw();
}

function closeDetail() {
  if (cityFocus && atlasCamera) cam = {...atlasCamera};
  atlasCamera = null;activeCell=null;
  selectedLocation = null;
  cityFocus = null;
  selected = -1;
  selectedRegion = null;
  $('#detail').hidden = true;
  if(lens==='city-detail' && $('#local-place'))$('#local-place').value='';
  $('#tooltip').hidden = true;
  navigate('#'+mapState({},true));
  requestDraw();
}

function requestDraw(){
  if(dirty)return;
  dirty=true;
  requestAnimationFrame(()=>{
    dirty=false;
    const target=cam;
    cam=motion.value(target);
    if(cam!==target)requestDraw();
    try{draw();}finally{cam=target;}
  });
}
for(const event of ['pointerdown','wheel','keydown'])canvas.addEventListener(event,()=>motion.cancel(cam),true);
function hex(x,y,r){ctx.beginPath();for(let k=0;k<6;k++){const a=(60*k-30)*Math.PI/180;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();}
function pathGeo(g){const ps=g.type==='MultiPolygon'?g.coordinates:g.type==='Polygon'?[g.coordinates]:[];ctx.beginPath();for(const p of ps)for(const r of p){r.forEach((v,i)=>{const a=project(...v);i?ctx.lineTo(...a):ctx.moveTo(...a)});ctx.closePath();}}
function draw(){
 if(!artWorld || !landCover)return;
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle='#dce3cd';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(cam.x,cam.y);ctx.scale(cam.s,cam.s);
 const r=grid.R, detail=mapDetail(r*cam.s);
 const view={left:-cam.x/cam.s,top:-cam.y/cam.s,right:(W-cam.x)/cam.s,bottom:(H-cam.y)/cam.s,scale:cam.s};
 const mappedCover=['terrain','cities','city-detail','landcover','heritage','industry','farms','parks'].includes(lens);
 if(mappedCover && lens!=='landcover')landCover.paintContext(ctx);
 if(data.adriatic){pathGeo(data.adriatic);ctx.fillStyle='#afccd0';ctx.fill();}
 if(mappedCover)landCover.paint(ctx,view,lens!=='landcover',drawMappedTree,display.decoration);
 for(let i=0;i<data.cells.length;i++){
   const c=data.cells[i],x=grid.cx(i),y=grid.cy(i);
   if(!c.o||x<view.left-r||x>view.right+r||y<view.top-r||y>view.bottom+r)continue;
   hex(x,y,r);
   if(!mappedCover){
     const t=Math.max(0,Math.min(1,c.e/1800));
     ctx.fillStyle=lens==='elevation'?`hsl(${105-75*t},${25+10*t}%,${73-27*t}%)`:'#cad1bc';
     ctx.fill();
   }
   if(lens!=='landcover' && lens!=='city-detail' && cam.s>2.5){
     ctx.strokeStyle='rgba(56,69,38,.16)';ctx.lineWidth=.55/cam.s;ctx.stroke();
   }
 }
if(municipalLenses[lens])paintLayers(ctx,data.provinces,cam,lens,other,W*split/100,selectedRegion,hovered);
else if(display.boundaries&&lens!=='city-detail'){
  ctx.strokeStyle='#443014aa';ctx.lineWidth=.8/cam.s;
  for(const p of data.provinces)ctx.stroke(p.path);
}
if(growthExplorer && (highlightedIds || highlightedId)){
  for(const p of data.provinces){
    if(highlightedIds&&!highlightedIds.has(p.id)){ctx.fillStyle='#f3f1e5bd';ctx.fill(p.path,'evenodd');}
    if(highlightedIds?.has(p.id)){ctx.strokeStyle='#765320';ctx.lineWidth=1.6/cam.s;ctx.stroke(p.path);}
  }
  const active=data.provinces.find(p=>p.id===highlightedId);
  if(active){ctx.strokeStyle='#243c32';ctx.lineWidth=4.5/cam.s;ctx.stroke(active.path);ctx.strokeStyle='#ffda72';ctx.lineWidth=2.3/cam.s;ctx.stroke(active.path);}
}
for(const c of data.countries){
  if(c.name==='Kosovo'||c.name==='Republic of Serbia')continue;
  pathGeo(c.geometry);ctx.strokeStyle='#788567';ctx.lineWidth=Math.min(.55,1.3/cam.s);ctx.stroke();
}
drawTerritory(ctx,artWorld.borders,cam.s,Boolean(municipalLenses[lens])||lens==='population');
if(lens==='city-detail'){
  if(localCity==='Novi Sad'){
    if(displayedGrid())drawGridCells(ctx,gridLayers.get(displayedGrid()),cam.s,activeCell);
    const city=data.centres.find(p=>p.name==='Novi Sad')?.region;
    if(city){ctx.strokeStyle='#647765';ctx.lineWidth=1.5/cam.s;ctx.setLineDash([5/cam.s,3/cam.s]);ctx.stroke(city.path);ctx.setLineDash([]);}
  }else drawCityBoundaries(ctx,cityDetail.groups.get(localCity).places,selectedLocation,cam.s);
}
if(display.rivers&&lens!=='landcover')for(const river of data.rivers){ctx.beginPath();river.points.forEach((p,i)=>{const a=project(...p);i?ctx.lineTo(...a):ctx.moveTo(...a)});ctx.strokeStyle='#518e9b';ctx.lineWidth=/Danube|Dunav/.test(river.name)?Math.min(1.8,5/cam.s):Math.min(.8,2.5/cam.s);ctx.lineJoin='round';ctx.stroke();ctx.strokeStyle='#b8d8d0';ctx.lineWidth=Math.min(.3,.9/cam.s);ctx.stroke();}
if (['terrain','cities','industry'].includes(lens)) drawTransport(ctx,artWorld.routes.filter(r=>r.kind==='rail'?display.rail:display.roads),detail,cam.s);
if(selected>=0 && !municipalLenses[lens] && lens!=='landcover'){hex(grid.cx(selected),grid.cy(selected),r);ctx.fillStyle='#f9e3a443';ctx.fill();ctx.strokeStyle='#fff2b8';ctx.lineWidth=Math.min(1.2,2.8/cam.s);ctx.stroke();}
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
      const symbolRadius=Math.min(r*.45,15/cam.s);
      drawCityTile(ctx,town,x,y,symbolRadius,{s:cam.s,Rpx:symbolRadius*cam.s,stateColor:[130,85,61]});
    }
  }
  for (const city of cities) {
    const focus = city === focusedPlace;
    const [x,y] = position(city);
    const [sx,sy]=screen(x,y);
    if(sx < -90 || sy < -90 || sx > W+90 || sy > H+90)continue;
    const radius = focus || cam.s<5 ? r : Math.min(r*.78,34/cam.s);
    const tile = city.kind==='settlement' ? {...city,population:city.rank} : city;
    drawCityTile(ctx,tile,x,y,radius,{s:cam.s,Rpx:radius*cam.s,selected:focus,seed:focus?selected:city.cell,stateColor:[149,50,49]});
  }
}
ctx.restore();
if(lens==='landcover'){
  const placed=[];
  ctx.save();ctx.font='600 12px Georgia';ctx.textAlign='left';ctx.lineJoin='round';
  const places=coverFocus?[coverFocus,...data.centres.filter(p=>p!==coverFocus)]:data.centres;
  for(const p of places){
    const [x,y]=screen(...project(p.lon,p.lat));
    if(x<-5||y<0||x>W||y>H)continue;
    const focus=p===coverFocus;
    ctx.beginPath();ctx.arc(x,y,focus?3.5:1.9,0,2*Math.PI);
    ctx.fillStyle='#493a2f';ctx.fill();ctx.strokeStyle='#fcf3dd';ctx.lineWidth=1;ctx.stroke();
    if(!focus && (cam.s<3 ? p.population<100000 : cam.s<7 && p.population<20000))continue;
    const w=ctx.measureText(placeName(p.name)).width+7;
    if(!focus && placed.some(([px,py,pw])=>x<px+pw&&x+w>px&&Math.abs(y-py)<16))continue;
    ctx.lineWidth=3;ctx.strokeText(placeName(p.name),x+6,y+4);ctx.fillText(placeName(p.name),x+6,y+4);
    placed.push([x,y,w]);
  }
  ctx.restore();
}
if(lens==='population'){for(const p of data.centres){const [x,y]=screen(...position(p));const radius=Math.sqrt(p.population/Math.PI)*.035;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle='#b8934655';ctx.fill();ctx.strokeStyle='#8d7136';ctx.lineWidth=1.5;ctx.stroke();}}
ctx.font='italic 14px Georgia';ctx.fillStyle='#53604aa3';ctx.textAlign='center';for(const [t,lo,la] of [['H U N G A R Y',19.68,46.49],['R O M A N I A',22.55,45.2],['B U L G A R I A',23,43.4],['B O S N I A',18.7,44.4],['M O N T E N E G R O',19.4,42.7],['N. MACEDONIA',21.9,41.74],['C R O A T I A',18.55,45.25]]){const a=screen(...project(lo,la));ctx.fillText(t,...a);}markers=[];
const [kx,anchorY]=screen(...project(20.89,42.58));
// At overview scale the regional label sits below the cluster of city symbols.
const ky=anchorY+(cam.s<3 ? 18+cam.s*22 : 0);
const statusVisible=kx>0 && kx<W && ky>10 && ky<H-15 && !cityFocus;
const statusBox={x:kx-62,y:ky-13,w:124,h:29};
if(statusVisible) {
  ctx.save();ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=3;
  ctx.strokeStyle='#f7f2df';ctx.fillStyle='#493c2e';
  ctx.font='600 13px Georgia';ctx.strokeText('Kosovo i Metohija',kx,ky);ctx.fillText('Kosovo i Metohija',kx,ky);
  ctx.font='600 10px system-ui';ctx.strokeText(translate('Claimed by Serbia · disputed'),kx,ky+13);ctx.fillText(translate('Claimed by Serbia · disputed'),kx,ky+13);
  ctx.restore();
}
$('#territory-key').hidden=!statusVisible;
const blockedRects=['.controls','#overview-wrap','#lens-dock','#detail','#map-key'].flatMap(sel=>{
  const box=$(sel).getBoundingClientRect();
  return box.width?[{x:box.left,y:box.top-canvas.getBoundingClientRect().top,w:box.width,h:box.height}]:[];
});
const banners=cityLens && display.banners ? drawBanners(ctx,{w:W,h:H,scale:cam.s,toScreen:screen},artWorld,{
  cities, selectedCity:focusedPlace, bannerFocus:focusedPlace,
  populationFloor:detail.bannerFloor,
  placeName,hidePopulation:!display.population,
  plaqueBounds:blockedRects.concat(statusVisible ? [statusBox] : cityFocus?.layout.map(({cell})=>{
    const [x,y]=screen(grid.cx(cell),grid.cy(cell));
    const m=Math.min(30,grid.R*cam.s*.46);
    return {x:x-m,y:y-m,w:2*m,h:2*m};
  })||[])
},null) : [];
const occupied=[...banners,...blockedRects].map(({x,y,w,h})=>[x,y,w,h]);
if(statusVisible)occupied.push([statusBox.x,statusBox.y,statusBox.w,statusBox.h]);
if (!cityFocus && (cityLens || municipalLenses[lens] || lens==='landcover')) {
  markers.push(...drawKosovoCities(ctx,(lon,lat)=>screen(...project(lon,lat)),W,H,occupied,selectedLocation));
}
if(display.context && !cityFocus)drawContext(ctx,(lon,lat)=>screen(...project(lon,lat)),occupied);
if (display.banners && !cityFocus && (lens==='terrain' || lens==='cities')) {
  // Smaller place names can sit beside a hex when a full population banner cannot fit.
  const labelled=new Set(banners.map(b=>b.city));
  let budget=Math.max(6,Math.floor(W*H/(detail.lod==='far'?72000:32000)));
  ctx.font='600 11px Georgia';ctx.textAlign='left';ctx.textBaseline='middle';
  for (const place of cities) {
    if(!budget)break;
    if(labelled.has(place))continue;
    const [x,y]=screen(...position(place)), w=Math.ceil(ctx.measureText(placeName(place.name)).width)+5;
    if(x<0 || y<0 || x>W || y>H)continue;
    const pad=Math.max(6,Math.min(15,grid.R*cam.s*.6));
    const box=[[x+pad,y-7],[x-pad-w,y-7],[x-w/2,y+pad]].find(([bx,by])=>
      bx>=2 && bx+w<W-2 && by>=2 && by+14<H-2 &&
      !occupied.some(([ox,oy,ow,oh])=>bx<ox+ow+2 && bx+w+2>ox && by<oy+oh+2 && by+16>oy));
    if(!box)continue;
    const [bx,by]=box;
    ctx.lineWidth=3;ctx.strokeStyle='#f8f2df';ctx.fillStyle='#384938';
    ctx.strokeText(placeName(place.name),bx+2,by+7);ctx.fillText(placeName(place.name),bx+2,by+7);
    occupied.push([bx,by,w,14]);markers.push({x:bx,y:by,w,h:14,place});budget--;
  }
  ctx.textBaseline='alphabetic';
}
if((lens==='terrain'&&!cityFocus)||lens==='heritage')for(const c of data.wonders){let [x,y]=screen(...project(c.lon,c.lat));
 if(lens==='terrain' && (c.designation==='tentative' || occupied.some(([bx,by,bw,bh])=>x+8>bx && x-8<bx+bw && y>by && y-12<by+bh)))continue;
 ctx.font=lens==='heritage'?'22px Georgia':'bold 16px Georgia';ctx.fillStyle='#765c27';ctx.strokeStyle='#fff6d4';ctx.lineWidth=3;const glyph=c.designation==='landmark'?'✦':c.designation==='tentative'?'△':'◇';ctx.strokeText(glyph,x,y);ctx.fillText(glyph,x,y);if(lens==='heritage' && cam.s>2.8){ctx.font='600 12px Georgia';
 const w=ctx.measureText(translate(c.name)).width+6;
 const by=[y+6,y-34].find(t=>!occupied.some(([a,b,c,d])=>a<x+w/2&&a+c>x-w/2&&t<b+d&&t+16>b));
 if(by!=null){ctx.strokeText(translate(c.name),x,by+12);ctx.fillText(translate(c.name),x,by+12);occupied.push([x-w/2,by,w,16]);}}markers.push({x:x-13,y:y-20,w:26,h:35,place:c});}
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
    const w=ctx.measureText(placeName(place.name)).width+5,bx=x-w/2,by=y+hit+1;
    if(occupied.some(([ox,oy,ow,oh])=>bx<ox+ow && bx+w>ox && by<oy+oh && by+14>oy))continue;
    ctx.strokeStyle='#faf5da';ctx.fillStyle='#293e32';ctx.lineWidth=3;
    ctx.strokeText(placeName(place.name),x,by+11);ctx.fillText(placeName(place.name),x,by+11);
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
if(!cityFocus && (lens==='farms'||lens==='parks'||lens==='terrain'&&cam.s>=3)){
  let places;
  if(lens==='farms')places=data.farms.filter(p=>farmCategory==='all'||p.category===farmCategory);
  else if(lens==='parks')places=naturalWonders;
  else places=cam.s>=6?[...naturalWonders,...data.farms]:naturalWonders;
  drawDiscoveryPlaces(ctx,places,{screenPoint:p=>screen(...project(p.lon,p.lat)),width:W,height:H,scale:cam.s,focused:places.includes(selectedLocation)?selectedLocation:null,occupied,markers,dedicated:lens!=='terrain'});
}
if(lens==='city-detail' && !displayedGrid())drawLocalPlaces(ctx,cityDetail.groups.get(localCity).places,selectedLocation,p=>screen(...project(p.lon,p.lat)),W,H,markers);
if(lens==='workplace'&&!other)drawCommuters(ctx,data,screen,project,markers,selectedRegion);
const routeKey=$('#route-key');
const routeLayer=['terrain','cities','industry'].includes(lens) && !cityFocus;
routeKey.hidden=!routeLayer || !(display.roads&&detail.roadRank||display.rail&&detail.railRank);
routeKey.querySelector('.road-key').hidden=!display.roads;
routeKey.querySelector('.rail-key').hidden=!display.rail||!detail.railRank;
const distance=cam.s>4?10:50;
overview?.draw(view);
$('#scale').textContent=distance+' km';$('.scale-line').style.width=distance*cam.s+'px';}
function at(px,py){return grid.cellAt((px-cam.x)/cam.s,(py-cam.y)/cam.s);}
function showDetail(html){atlasMenu.makeRoomForDetail();selectedLocation=null;cityFocus=null;selectedRegion=null;$('#detail').innerHTML='<button class="close" aria-label="Close place details">×</button>'+html;$('#detail').hidden=false;$('#detail').scrollTop=0;$('#detail .close').onclick=closeDetail;}
function focusCover(place) {
  closeDetail();
  setLens('landcover');coverFocus=place;
  const [x,y]=project(place.lon,place.lat);
  cam.s=W<=600?12:15;
  cam.x=(W<=600?W*.5:(W+260)*.5)-x*cam.s;
  cam.y=H*.49-y*cam.s;
  navigate('#'+new URLSearchParams({place:place.name,kind:place.kind,lens}));
  requestDraw();
}
function frameLocal(place){
  const extent=cityDetail.groups.get(localCity).extent;
  if(place){
    let bounds=place.extent;
    if(!bounds){
      const [x,y]=project(place.lon,place.lat);
      bounds=[x-8,y-6,x+8,y+6];
    }
    cam=fitExtent(bounds,W,H,true);
  }else cam=fitExtent(extent,W,H);
  requestDraw();
}
function openLocalCity(city){
  if(!cityDetail.groups.has(city))return;
  closeDetail();
  localCity=city;gridMode='settlements';activeCell=null;
  setLens('city-detail');
  navigate('#'+mapState({},true));
  frameLocal();
  atlasMenu.showKey();
}
function bindCitizens(){
  const ranks=$('.citizen-ranks');
  if(!ranks)return;
  const selectFigure=event=>{
    const button=event.target.closest('.citizen-slot');
    if(!button || ranks.dataset.family===button.dataset.family)return;
    ranks.dataset.family=button.dataset.family;
    for(const slot of ranks.children)slot.classList.toggle('chosen',slot.dataset.family===button.dataset.family);
    $('.citizen-readout').textContent=button.dataset.description;
  };
  ranks.onpointerover=selectFigure;ranks.onfocusin=selectFigure;ranks.onclick=selectFigure;
}
function updateGridControls(){
  const select=$('#local-grid'),status=$('#local-grid-status');
  if(lens!=='city-detail'||localCity!=='Novi Sad'||!select)return;
  const shown=displayedGrid();
  select.value=gridMode;
  const missing=gridErrors.get(gridMode)?.code==='NO_SNAPSHOT';
  $('#retry-grid').hidden=!gridErrors.has(gridMode)||(missing&&shown==='estimate');
  let message='';
  if(gridLoads.has(gridMode))message=gridMode==='estimate'?'Loading the bundled estimate…':'Loading the stored census grid…';
  else if(gridMode==='census'&&gridErrors.has('census')){
    message=shown==='estimate'?(missing?'2022 RZS cells have not been archived. Showing the 2020 JRC estimate.':'Census file unavailable. Showing the 2020 JRC estimate.'):
      gridLoads.has('estimate')?'Loading the bundled estimate…':'Grid unavailable. Showing census settlements.';
  }else if(gridErrors.has(gridMode))message='The bundled estimate could not be loaded.';
  else if(shown)message=shown==='estimate'?'Bundled with the atlas.':'Select a cell for its published census count.';
  status.textContent=message;
  $('#legend-title').textContent=shown?'NOVI SAD · POPULATION GRID':'NOVI SAD · CENSUS SETTLEMENTS';
  $('#lens-note').textContent=shown?'Select a 1 km² cell on the map.':'Select a settlement to see its 2022 census population.';
  $('#legend-items').innerHTML=shown?gridLegend(shown):cityDetailLegend(localCity);
}
function fetchGrid(mode){
  if(gridLayers.has(mode))return;
  if(!gridLoads.has(mode)){
    gridErrors.delete(mode);
    const load=import('./novi-sad-grid.js?v=962ef485a9').then(m=>m.loadPopulationLayer(mode))
      .then(cells=>gridLayers.set(mode,prepareGrid(cells,project)))
      .catch(error=>gridErrors.set(mode,error)).finally(()=>gridLoads.delete(mode));
    gridLoads.set(mode,load);
  }
  return gridLoads.get(mode);
}
async function showPopulationLayer(mode){
  closeDetail();gridMode=mode;
  navigate('#'+mapState({},true));
  if(mode!=='settlements'){
    const load=fetchGrid(mode);
    updateGridControls();requestDraw();await load;
    // The pending census request must not switch a visitor away from another view.
    if(mode==='census'&&gridErrors.has(mode)&&gridMode===mode&&lens==='city-detail'&&localCity==='Novi Sad'){
      const fallback=fetchGrid('estimate');
      updateGridControls();requestDraw();await fallback;
    }
  }
  updateGridControls();requestDraw();
}
function gridCellAt(x,y){
  return displayedGrid() && gridLayers.get(displayedGrid()).find(c=>hitContext.isPointInPath(c.path,(x-cam.x)/cam.s,(y-cam.y)/cam.s,'evenodd'));
}
function showGridCell(cell){
  selected=-1;
  const estimate=displayedGrid()==='estimate';
  const context=estimate?'2020 population estimate':'2022 census';
  const credit=estimate?'European Commission JRC · GHS-POP':'RZS GeoCensus';
  const method=estimate?'<p>JRC estimated the 2020 population using census inputs and the distribution of built-up land. The Serbian inputs include the 2011 census.</p>':'';
  showDetail('<div class="tag">Novi Sad · '+context+'</div><h2>1 km² cell</h2><div class="value">'+esc(gridReading(cell))+'</div><p>'+esc(cell.id)+'</p>'+method+'<small>The figure covers the full cell, including any part outside the city boundary.</small><p><a href="'+(estimate?estimateSource:geoCensus)+'" target="_blank" rel="noreferrer">'+credit+'</a></p>');
  activeCell=cell;navigate('#'+mapState({},true));requestDraw();
}
function selectLocal(p){
  gridMode='settlements';activeCell=null;
  const changed=localCity!==p.localParent || lens!=='city-detail';
  if(cityFocus)closeDetail();
  localCity=p.localParent;
  setLens('city-detail');
  selected=-1;atlasCamera=null;
  showDetail(localCard(p,data.municipalEconomy)+(p.localPath?citizenRow(p.occupations)+municipalDetails(p):''));
  selectedLocation=p;
  $('#local-all').onclick=()=>openLocalCity(localCity);
  const parent=data.centres.find(c=>c.name===localCity);
  $('#local-parent').onclick=()=>selectPlace(parent);
  if(p.localPath)$('#local-compare').onclick=()=>{
    navigate('#'+mapState({view:'municipalities',a:p.id,b:parent.region.id}));
    showEconomy();
  };
  bindCitizens();
  $('#local-place').value=p.name;
  navigate('#'+mapState({place:p.name,kind:p.kind},true));
  return changed;
}
function selectPlace(p,fly=true){
 if(fly||p.kind==='town'||p.kind==='city')motion.begin(cam);
 if(growthExplorer){
   if(p.kind==='municipality'){growthExplorer.pick(p.id);return;}
   closeGrowthExplorer();
 }
 if(p.localPath || p.kind==='census-settlement'){
   const changed=selectLocal(p);
   if(fly || changed)frameLocal(p);else requestDraw();
   return;
 }
 if(p.kind==='farm'||p.kind==='park'){
   const target=p.kind==='farm'?'farms':'parks';
   if(p.kind==='farm'&&farmCategory!=='all'&&farmCategory!==p.category)farmCategory='all';
   setLens(target);
   const [x,y]=project(p.lon,p.lat);
   if(fly){cam.s=Math.max(cam.s,3);cam.x=W*(W<600?.5:.46)-x*cam.s;cam.y=H*(W<600?.29:.43)-y*cam.s;}
   selected=grid.cellAt(x,y);
   showDetail(p.kind==='farm'?farmDetails(p):parkDetails(p));selectedLocation=p;
   navigate('#'+mapState({place:p.name,kind:p.kind}));requestDraw();return;
 }

 if(p.hasStatistics===false){
   if(!['terrain','cities','elevation','population','landcover'].includes(lens) && !municipalLenses[lens])setLens('cities');
   const [x,y]=project(p.lon,p.lat);
   if(fly){cam.s=Math.max(cam.s,4);cam.x=W*(W<=600 ? .50 : .54)-x*cam.s;cam.y=H*(W<=600 ? .30 : .43)-y*cam.s;}
   selected=grid.cellAt(x,y);
   showDetail('<div class="tag">Kosovo i Metohija</div><h2>'+esc(p.name)+'</h2><p>No data</p>');
   selectedLocation=p;
   navigate('#'+new URLSearchParams({place:p.name,kind:p.kind,lens}));
   requestDraw();return;
 }
 if(p.kind==='settlement'){
   const centre=data.towns.find(t=>t.id===p.id) || data.cities.find(c=>c.name===p.name && Math.hypot(c.lon-p.lon,c.lat-p.lat)<.1);
   if(centre)p=centre;
 }
 if(lens==='landcover' && ['city','town','settlement'].includes(p.kind)){focusCover(p);return;}
 if(p.kind==='district'){
   const card=document.getElementById('district-'+p.code);
   if(card && cityFocus){
     if($('#detail').dataset.size==='folded')cityFocus.resize('half');
     cityFocus.activeDistrict=p.code;
     card.scrollIntoView({block:'nearest'});
     card.focus({preventScroll:true});
     requestDraw();
   }
   return;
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

    const model=cityModel(p,region,data.nationalJobs);
    const layout=districtHexes(grid,data.cells,selected,model.districts,artWorld.cityByCell);
    showDetail(cityView(model));
    cityFocus={model,layout,activeDistrict:null};
    bindProfile(model,data,{selectPlace,openModal});
    cityFocus.resize=bindSheet($('#detail'),()=>frameCity(selected));
    frameCity(selected);
    $('.cover-link').onclick=()=>focusCover(p);
    bindCitizens();
    if(cityAreas.includes(p.name)){
      const button=document.createElement('button');
      button.type='button';button.className='cover-link local-link';
      button.textContent=p.name==='Novi Sad'?'Explore 16 census settlements':'Explore '+cityDetail.groups.get(p.name).places.length+' city municipalities';
      button.onclick=()=>openLocalCity(p.name);
      $('.cover-link').after(button);
    }
    $('#detail .close').setAttribute('aria-label','Return to atlas');
    $('#detail .close').title='Return to atlas';
    for(const btn of document.querySelectorAll('[data-city-section]'))btn.onclick=()=>{
      cityFocus.tab=btn.dataset.citySection;
      document.getElementById(cityFocus.tab)?.scrollIntoView({block:'start'});
      navigate('#'+mapState());
    };
    navigate('#'+mapState({place:p.name,kind:p.kind},true));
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
  navigate('#place='+encodeURIComponent(p.name)+'&lens='+lens+'&kind='+p.kind);
  requestDraw();return;
}
if(p.kind==='wonder'&&lens!=='heritage')setLens('heritage');if(p.kind==='city'&&['heritage','industry','employment'].includes(lens))setLens('cities');const [x,y]=project(p.lon,p.lat);selected=grid.cellAt(x,y);if(fly){cam.s=Math.max(cam.s,2);cam.x=(W<600?W*.5:W*.53)-x*cam.s;cam.y=H*.38-y*cam.s;}showDetail(`<div class="tag">${p.kind==='wonder'?(p.designation==='landmark'?'CULTURAL LANDMARK':p.designation==='tentative'?'UNESCO TENTATIVE LIST':'WORLD HERITAGE'):'CITY OF SERBIA'}</div><h2>${esc(p.name)}</h2>${p.kind==='wonder'?`<span class="pill">${esc(p.tag)}</span><p>${esc(p.description)}</p><a href="${p.url}" target="_blank" rel="noreferrer">Read the source record ↗</a>`:`<div class="value">${fmt(p.population)}</div><small>${esc(p.source)}</small><a class="source-link" href="${p.sourceUrl}" target="_blank" rel="noreferrer">View RZS source ↗</a><div class="population-bar"><i style="width:${p.men/p.population*100}%"></i></div><div class="sex-labels"><span>Men ${fmt(p.men)}</span><span>Women ${fmt(p.women)}</span></div><hr><div class="tag">THE LAND BENEATH THE CITY</div><p>${relief(data.cells[selected]?.e||0)} · ${fmt(data.cells[selected]?.e)} m at hex center</p>`}<hr><small>${p.lat.toFixed(3)}° N · ${p.lon.toFixed(3)}° E<br>Locations are points; statistics describe the source's geographic unit.</small>${p.kind==='city'&&municipality?municipalDetails(municipality):''}`);navigate(`#place=${encodeURIComponent(p.name)}&lens=${lens}`);requestDraw();}
function showRegion(p){
  const metric=municipalLenses[lens];
  const city=data.centres.find(c=>c.region===p);
  const source=lens==='professionals'||lens==='agriculture'
    ? ['RZS census occupations','https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US']
    : lens==='density'?['RZS population estimate',p.populationSourceUrl]:['RZS registered employment',p.sourceUrl];
  const sourceLink=source[1] ? '<a class="source-link" target="_blank" rel="noreferrer" href="'+esc(source[1])+'">'+source[0]+'</a>' : '';
  const period=lensPeriod();
  const extra=timelineDetails(lens,p)|| (growthKeys.includes(lens)?growthDetail(data,p):lens==='workplace'?workplaceDetails(data,p):
    lens==='tourism'?(data.tourism?tourism.tourismDetails(p,data.tourism,tourMonth,tourGroup):tourError?'<p>Tourism records could not be loaded.</p>':'<p>Loading tourism records…</p>'):'');
  showDetail('<div class="tag">Municipality · '+esc(period)+'</div><h2>'+esc(p.name)+'</h2>'+
    '<div class="metric-name">'+esc(metric.label)+'</div><strong class="municipal-value">'+esc(metricLabel(lens,p))+'</strong>'+
    ((lens==='tourism'?'<div id="tour-card-controls"></div><div id="tour-card-data">'+extra+'</div>':extra)||'<p>'+esc(metricDetail(lens,p))+'</p>'+sourceLink)+(city?'<button class="city-link">Open City View</button>':'')+municipalDetails(p));
  selectedRegion=p;
  if(other){
    const side=document.createElement('p');
    side.textContent=municipalLenses[other].label+' · '+lensPeriod(other)+' · '+metricLabel(other,p);
    $('.municipal-value').after(side);
  }
  if(lens==='workplace')bindFlows($('#detail'),p,data);
  if(lens==='tourism' && data.tourism)mountTourismControls($('#tour-card-controls'),'card');
  if(city)$('.city-link').onclick=()=>selectPlace(city);
  navigate('#'+mapState({place:p.name,kind:p.kind}));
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
   +(p.localPath?'<small>'+boundaryCredit+'</small>':'<small>2017 boundaries · © OpenStreetMap contributors via geoBoundaries, ODbL.</small>');
}
const hitContext=document.createElement('canvas').getContext('2d');
function selectHex(i,point){
  if(i<0)return;
  const xy=point || [grid.cx(i),grid.cy(i)];
  if(municipalLenses[lens]){
    const region=data.provinces.find(p=>hitContext.isPointInPath(p.path,...xy,'evenodd'));
    if(region){selectPlace(region,false);return;}
  }
  selected=i;
  const c=data.cells[i], summary=landCover.meta.hexes[i];
  const kosovo=hitContext.isPointInPath(artWorld.borders.kosovo,...xy,'evenodd');
  const lon=18+xy[0]/79.9,lat=46.5-xy[1]/111.2;
  const shares=Object.entries(summary?.shares||{}).sort((a,b)=>b[1]-a[1]).filter(([,v])=>v>=.1);
  const breakdown=shares.map(([code,pct])=>{
    const item=landCover.classes.get(Number(code));
    return '<li><span><i style="background:'+item.color+'"></i>'+esc(item.name)+'</span><strong>'+pct.toFixed(1)+'%</strong></li>';
  }).join('');
  const status=kosovo?'<p>'+statusExplanation+' RZS census data is unavailable here.</p>':'';
  showDetail('<div class="tag">HEX '+i+' · '+(kosovo?'KOSOVO I METOHIJA · DISPUTED':c.o===1?'SERBIA':'MAP LOCATION')+'</div>'+
    '<h2>Land and relief</h2><p class="sample-point">'+lat.toFixed(4)+'° N · '+lon.toFixed(4)+'° E</p>'+
    '<div class="cover-reading" aria-live="polite"></div>'+
    (breakdown?'<h3>Land cover in this hex</h3><ul class="cover-shares">'+breakdown+'</ul><small>Shares of classified area inside the mapped outline.</small>':'')+
    '<p>'+relief(c.e)+' · '+fmt(c.e)+' m at the hex centre.</p>'+status+
    '<small>ESA WorldCover 2021 · 10 m source, generalized for display. <a href="https://esa-worldcover.org/en/data-access">Source</a></small>');
  const reading=$('.cover-reading');
  landCover.classAt(lon,lat).then(item=>{
    if(!reading.isConnected)return;
    reading.textContent=item?'At this point · '+item.name:'No land-cover sample at this point';
  });
  requestDraw();
}
function zoom(factor,x=W/2,y=H/2){
  if(x===W/2&&y===H/2)motion.begin(cam);
  const anchor={x,y};
  zoomCamera(cam,cam,anchor,anchor,factor);
  requestDraw();
}
canvas.addEventListener('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.001),e.clientX-r.left,e.clientY-r.top);},{passive:false});
function regionAt(x,y){
  const px=(x-cam.x)/cam.s,py=(y-cam.y)/cam.s;
  return data.provinces.find(p=>hitContext.isPointInPath(p.path,px,py,'evenodd'));
}
function markerAt(x,y){
  const hits=[...markers].reverse();
  const exact=hits.find(m=>x>=m.x && x<=m.x+m.w && y>=m.y && y<=m.y+m.h);
  if(exact||W>700)return exact;
  const distance=m=>Math.hypot(Math.max(0,Math.abs(x-m.x-m.w/2)-m.w/2),Math.max(0,Math.abs(y-m.y-m.h/2)-m.h/2));
  return hits.filter(m=>distance(m)<10).sort((a,b)=>distance(a)-distance(b))[0];
}
function hoverMap(x,y){
  if(!artWorld)return;
  if(lens==='city-detail'){
    const cell=gridCellAt(x,y),place=cell||localPlaceAt(x,y),tooltip=$('#tooltip');
    canvas.style.cursor=place?'pointer':'grab';tooltip.hidden=!place;
    if(place){
      tooltip.textContent=cell?gridReading(cell):place.name+' · '+(place.localPath?fmt(place.annual?.net.at(-1))+' RSD net / month':fmt(place.population)+' residents');
      tooltip.style.left=Math.max(4,Math.min(W-220,x+14))+'px';tooltip.style.top=Math.max(4,y-35)+'px';
    }
    return;
  }
  const i=at(x,y),marker=markerAt(x,y);
  const region=municipalLenses[lens]?regionAt(x,y):null;
  if(hovered!==region){hovered=region;requestDraw();}
  const metric=other&&x>W*split/100?other:lens;
  if(growthExplorer)growthExplorer.hover(region?.id);
  canvas.style.cursor=marker||region?'pointer':'grab';
  const tooltip=$('#tooltip');
  if(i<0 && !region){tooltip.hidden=true;return;}
  tooltip.textContent=marker?.place.kind==='flow'?marker.place.name:region?region.name+' · '+metricLabel(metric,region)+rankSuffix(data.provinces,metric,region):marker?marker.place.name:relief(data.cells[i].e)+' · '+fmt(data.cells[i].e)+' m';
  tooltip.style.left=Math.max(4,Math.min(W-325,x+15))+'px';
  tooltip.style.top=Math.max(5,y-35)+'px';
  tooltip.hidden=false;
}
function localPlaceAt(x,y){
  return markerAt(x,y)?.place || cityDetail.groups.get(localCity).places.find(p=>p.localPath&&hitContext.isPointInPath(p.localPath,(x-cam.x)/cam.s,(y-cam.y)/cam.s,'evenodd'));
}
function tapMap(x,y){
  if(!artWorld)return;
  if(lens==='city-detail'){
    const cell=gridCellAt(x,y);if(cell){showGridCell(cell);return;}
    const place=localPlaceAt(x,y);
    if(place)selectPlace(place,false);
    return;
  }
  const place=markerAt(x,y)?.place;
  if(growthExplorer){
    const region=regionAt(x,y);
    if(region)growthExplorer.pick(region.id);
    return;
  }
  if(place?.kind==='flow'){selectPlace(place.origin,false);return;}
  if(place?.hasStatistics===false){selectPlace(place,false);return;}
  if(municipalLenses[lens]){
    const region=regionAt(x,y);
    if(region){selectPlace(region,false);return;}
  }else if(place){selectPlace(place,false);return;}
  selectHex(at(x,y),[(x-cam.x)/cam.s,(y-cam.y)/cam.s]);
}
bindMapPointers(canvas,{
  getCamera:()=>cam,draw:requestDraw,tap:tapMap,hover:hoverMap,
  clearHover:()=>{hovered=null;requestDraw();$('#tooltip').hidden=true;if(growthExplorer)growthExplorer.hover(null);}
});
$('#zoom-in').onclick=()=>zoom(1.3);$('#zoom-out').onclick=()=>zoom(1/1.3);$('#reset').onclick=()=>{if(lens==='city-detail'){openLocalCity(localCity);return;}if(growthExplorer){reset();return;}selectedLocation=null;coverFocus=null;selectedRegion=null;cityFocus=null;$('#detail').hidden=true;selected=-1;navigate('#'+mapState({},true));reset();};
const mapNotes = {
  'city-detail':'Select a municipality or census settlement.',
  farms:'Select an emblem to see the 2023 agricultural census figures for its municipality.',
  parks:'Select a national park to explore its landscape, protected area and designation.',
  landcover:'Select a point for its 2021 satellite land cover and the mix across its hex.',
  terrain:'Ridges are shaded from the northwest. Zoom in for woodland and 200 m elevation contours.', elevation:'Height above sea level at each hex centre.',
  cities:'Explore city and town seats. Zoom in for more names or search for any place.', industry:'Explore power stations and mineral resources.',
  heritage:'UNESCO sites and selected cultural landmarks.', population:'Circle area represents the 2022 population of each city or municipality.'
};
function lensPeriod(metric=lens){
  if(timelinePeriod(metric))return timelinePeriod(metric);
  if(growthKeys.includes(metric))return data.growthPeriod.join('–');
  if(metric==='tourism')return [months[tourMonth-1],data.tourism?.year].filter(Boolean).join(' ');
  return '2022';
}

function mapState(overrides={},clean=false){
  const state=new URLSearchParams(clean?'':location.hash.slice(1));
  state.set('lens',lens);
  for(const key of ['camera','compare','split','tab','trend','id'])state.delete(key);
  if(state.get('advisor')!=='economy')state.delete('year');
  state.delete('base');state.delete('otherYear');
  for(const [k,v] of Object.entries(timelineState(lens,other)))state.set(k,v);
  if(other){state.set('compare',other);state.set('split',split);}
  if(cityFocus){
    if(cityFocus.tab)state.set('tab',cityFocus.tab);
    if(cityFocus.model.place.id)state.set('id',cityFocus.model.place.id);
    const trend=$('[data-trend][aria-pressed=true]')?.dataset.trend;
    if(trend)state.set('trend',trend);
  }
  for(const key of ['from','to','resource','month','group','area','grid'])state.delete(key);
  if([lens,other].some(id=>growthKeys.includes(id)) && data?.growthPeriod){
    state.set('from',data.growthPeriod[0]);state.set('to',data.growthPeriod[1]);
  }
  if(lens==='city-detail'){state.set('area',localCity);if(localCity==='Novi Sad'&&gridMode!=='settlements')state.set('grid',gridMode==='census'?'1km':'estimate');}
  if(lens==='farms' && farmCategory!=='all')state.set('resource',farmCategory);
  if(lens==='tourism'||other==='tourism'){state.set('month',tourMonth);state.set('group',tourGroup);}
  for(const [key,value] of Object.entries(overrides))state.set(key,value);
  return state;
}

function openGrowthExplorer(){
  const panel=$('#growth-explorer');
  if(!artWorld || !panel.hidden)return;
  if(!$('#detail').hidden)closeDetail();
  coverFocus=null;
  panel.hidden=false;
  setLens(growthKeys.includes(lens)?lens:'salary-growth');
  atlasMenu.makeRoomForDetail();
  growthExplorer=mountGrowthExplorer(panel,data,{
    lens:()=>lens,
    period:(a,b)=>{setGrowthPeriod(data,a,b);setLens(lens);},
    map:setLens,
    save:(x,y)=>navigate('#'+mapState({advisor:'explorer',x,y},true)),
    highlight:(ids,id)=>{highlightedIds=ids;highlightedId=id;requestDraw();},
    directory:()=>{closeGrowthExplorer();explorer();},
    localCity:p=>data.centres.find(c=>c.region===p && cityAreas.includes(c.name))?.name,
    inside:city=>{closeGrowthExplorer();openLocalCity(city);},
    city:p=>{closeGrowthExplorer();selectPlace(data.centres.find(c=>c.region===p)||p);},
    close:closeGrowthExplorer
  });
  reset();panel.querySelector('.gx-close').focus({preventScroll:true});
}

function closeGrowthExplorer(){
  if(!growthExplorer)return;
  growthExplorer.destroy();growthExplorer=null;
  const panel=$('#growth-explorer');
  panel.hidden=true;panel.replaceChildren();
  highlightedIds=null;highlightedId=null;
  navigate('#'+mapState({},true));
  renderLensControls();reset();
  $('#advisors-button').focus({preventScroll:true});
}

function ensureTourism(){
  if(data.tourism || tourPending || tourError)return tourPending;
  tourPending=import('./tourism.js?v=6072f66295').then(module=>{
    tourism=module;
    return tourism.loadTourism(data);
  }).then(dataset=>{
    data.tourism=dataset;tourism.applyTourism(data,dataset,tourMonth,tourGroup);
    if(lens==='tourism'){setLens(lens);if(selectedRegion)showRegion(selectedRegion);}else{updateComparison();requestDraw();}
  }).catch(()=>{
    tourError=true;
    if(lens==='tourism'){renderLensControls();if(selectedRegion)showRegion(selectedRegion);}
  }).finally(()=>{tourPending=null;});
}

function renderLensControls(){
  const controls=$('#lens-controls');
  controls.replaceChildren();
  controls.hidden=false;
  if(timelineControls(lens,controls,()=>{
    const m=municipalLenses[lens];
    $('#legend-title').textContent=(m.label+' · '+m.unit+' · '+lensPeriod()).toUpperCase();
    updateComparison();
    if(selectedRegion){showRegion(selectedRegion);atlasMenu.showKey();}
    navigate('#'+mapState());requestDraw();
  }))return;
  if(lens==='city-detail'){
    const census=localCity==='Novi Sad';
    controls.innerHTML='<label>City <select id="local-city"></select></label><label>'+(census?'Settlement':'Municipality')+' <select id="local-place"></select></label>';
    const cities=$('#local-city'),places=$('#local-place');
    for(const city of cityAreas)cities.add(new Option(city,city));
    cities.value=localCity;cities.onchange=()=>openLocalCity(cities.value);
    const rows=cityDetail.groups.get(localCity).places;
    places.add(new Option('All '+rows.length,''));
    for(const p of rows)places.add(new Option(p.name,p.name));
    places.value=selectedLocation?.localParent===localCity?selectedLocation.name:'';
    places.onchange=()=>places.value?selectPlace(rows.find(p=>p.name===places.value)):openLocalCity(localCity);
    if(census){
      const field=document.createElement('label'),gridSelect=document.createElement('select');
      field.textContent='Population layer';gridSelect.id='local-grid';
      gridSelect.add(new Option('Settlements · RZS census 2022','settlements'));
      gridSelect.add(new Option('1 km² estimate · JRC 2020','estimate'));
      gridSelect.add(new Option('1 km² census · RZS 2022','census'));
      gridSelect.onchange=()=>showPopulationLayer(gridSelect.value);
      const retry=document.createElement('button'),status=document.createElement('small');
      retry.type='button';retry.id='retry-grid';retry.textContent='Retry grid';retry.onclick=()=>showPopulationLayer(gridMode);
      status.id='local-grid-status';status.setAttribute('role','status');
      field.append(gridSelect);controls.append(field,status,retry);
      const portal=document.createElement('a');portal.href=geoCensus;portal.target='_blank';portal.rel='noreferrer';portal.textContent='Open RZS GeoCensus';
      const source=document.createElement('small');source.append(portal);controls.append(source);
      updateGridControls();
    }
    return;
  }
  if(lens==='farms'){
    const label=document.createElement('label'),select=document.createElement('select');
    label.textContent='Signature resource';select.id='farm-category';
    select.add(new Option('All resources','all'));
    for(const [key,r] of Object.entries(farmCategories))select.add(new Option(r.label,key));
    select.value=farmCategory;
    select.onchange=()=>{
      farmCategory=select.value;
      if(selectedLocation?.kind==='farm' && farmCategory!=='all' && selectedLocation.category!==farmCategory)closeDetail();
      navigate('#'+mapState());requestDraw();
    };
    label.append(select);controls.append(label);return;
  }
  if(growthKeys.includes(lens) && $('#growth-explorer').hidden){
    const button=document.createElement('button');button.type='button';button.textContent='Open growth Explorer';
    button.onclick=openGrowthExplorer;controls.append(button);return;
  }
  if(lens!=='tourism'){controls.hidden=true;return;}
  if(!data.tourism){
    controls.textContent=tourError?'Tourism records could not be loaded.':'Loading tourism records…';
    if(tourError){const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>{tourError=false;setLens('tourism');};controls.append(retry);}
    return;
  }
  mountTourismControls(controls,'legend');
}

function mountTourismControls(controls,location){
  const prefix=location==='legend'?'tour':'tour-card';
  controls.innerHTML='<label>Month <input id="'+prefix+'-month" type="range" min="1" max="12" step="1"></label><label>Visitors <select id="'+prefix+'-group"><option value="total">All visitors</option><option value="domestic">Domestic</option><option value="foreign">Foreign</option></select></label><small class="tour-coverage"></small>';
  const month=controls.querySelector('input'),group=controls.querySelector('select');
  function update(){
    tourMonth=Number(month.value);tourGroup=group.value;
    tourism.applyTourism(data,data.tourism,tourMonth,tourGroup);
    syncTourismControls();
    $('#legend-title').textContent=(municipalLenses.tourism.label+' · '+municipalLenses.tourism.unit+' · '+lensPeriod()).toUpperCase();
    if(selectedRegion && $('#tour-card-data')){
      $('#detail .tag').textContent='Municipality · '+lensPeriod();
      $('#detail .municipal-value').textContent=metricLabel(lens,selectedRegion);
      $('#tour-card-data').innerHTML=tourism.tourismDetails(selectedRegion,data.tourism,tourMonth,tourGroup);
    }
    navigate('#'+mapState());requestDraw();
  }
  month.oninput=update;group.onchange=update;
  syncTourismControls();
}

function syncTourismControls(){
  const available=data.tourism.coverage[tourGroup][tourMonth-1];
  for(const holder of document.querySelectorAll('#lens-controls, #tour-card-controls')){
    const month=holder.querySelector('input'), group=holder.querySelector('select'), note=holder.querySelector('.tour-coverage');
    if(!month||!group||!note)continue;
    month.value=tourMonth;month.setAttribute('aria-valuetext',months[tourMonth-1]);group.value=tourGroup;
    note.textContent=available+' of '+data.provinces.length+' mapped areas have a published figure for '+months[tourMonth-1]+'.';
  }
}

function coverLegend(){
  const codes=lens==='landcover'?[10,30,40,50,80,20,60,90,100]:[10,30,40,50,80];
  return codes.map(code=>{
    const item=landCover.classes.get(code);
    const color=lens==='landcover'?item.color:landCover.terrainColors[code];
    return '<span><i style="background:'+color+'"></i>'+esc(item.name)+'</span>';
  }).join('');
}
function setLens(l){
  if(l!=='landcover')coverFocus=null;
  if(cityFocus && !['terrain','cities','population'].includes(l))closeDetail();
  if(l!==lens){motion.fade(canvas);other='';hovered=null;}
  lens=l;
  document.querySelector('main').classList.toggle('local-map',l==='city-detail');
  navigate('#'+mapState());
  atlasMenu.setLens(l);
  $('#lens-note').textContent=municipalLenses[l]?.note ?? mapNotes[l];
  if(l==='workplace')$('#lens-note').textContent+=' Lines show six reported worker flows to Belgrade in 2022. Select an origin for details.';
  const legend=$('#legend-items');
  legend.parentElement.classList.toggle('metric-legend',Boolean(municipalLenses[l]));
  if(municipalLenses[l]){
    const metric=municipalLenses[l];
    $('#legend-title').textContent=(metric.label+' · '+metric.unit+' · '+lensPeriod()).toUpperCase();
    legend.innerHTML=legendItems(l);
  }else{
    const title={'city-detail':localCity+' · '+(localCity==='Novi Sad'?'census settlements':'city municipalities'),farms:'Farm resources · RZS 2023',parks:'Natural wonders · National parks',terrain:'Terrain · WorldCover 2021',landcover:'Land cover · WorldCover 2021',cities:'Cities and towns',industry:'Industry',elevation:'Elevation · metres',heritage:'Cultural heritage',population:'Population · RZS 2022 estimate'};
    $('#legend-title').textContent=(title[l]||'Terrain').toUpperCase();
    const items={
      'city-detail':cityDetailLegend(localCity,data.municipalEconomy.years.at(-1)),
      farms:'<span>Municipal agricultural specialities</span>',parks:'<span>Five designated national parks</span>',terrain:coverLegend(),landcover:coverLegend(),cities:coverLegend(),
      industry:'<span>Power stations by fuel</span><span>Mines by commodity</span>',
      population:'<span>○ Circle area = city or municipal population</span>',
      elevation:'<span>0 m</span><span class="elevation-ramp"></span><span>1,800+ m</span>',
      heritage:'<span>◇ Inscribed</span><span>△ Tentative</span><span>✦ Landmark</span>'
    };
    legend.innerHTML=items[l]||'<span><i style="background:#a7b978"></i>Lowlands</span><span><i style="background:#728c66"></i>Hills</span><span><i style="background:#a8a18a"></i>Mountains</span><span><i style="background:#74b3bd"></i>Rivers</span>';
  }
  renderLensControls();
  if(l==='tourism')ensureTourism();
  updateComparison();
  requestDraw();
}
function updateComparison(){
  const m=municipalLenses[lens],select=$('#other-lens');
  $('#split-controls').hidden=$('#compact-key').hidden=!m;
  $('#divider').hidden=$('#split-line').hidden=!m||!other;
  if(!m)return;
  select.replaceChildren(new Option('Single map',''));
  for(const [id,metric] of Object.entries(municipalLenses)){
    if(id!==lens)select.add(new Option(metric.label,id));
  }
  select.value=other;
  $('#split-legend').innerHTML=other?'<b>'+municipalLenses[other].label+' · '+lensPeriod(other)+'</b><br>'+legendItems(other):'';
  $('#compact-key').innerHTML=[lens,other].filter(Boolean).map(id=>{
    const metric=municipalLenses[id];
    return metric.label+' · '+lensPeriod(id)+'<br>'+metric.bins[0]+'<i style="background:linear-gradient(90deg,'+metric.colors.join(',')+')"></i>'+metric.bins.at(-1);
  }).join('<br>');
}
$('#compact-key').onclick=()=>atlasMenu.showKey();
$('#other-lens').onchange=e=>{other=e.target.value;if(other==='tourism')ensureTourism();updateComparison();if(selectedRegion)showRegion(selectedRegion);navigate('#'+mapState());requestDraw();};
$('#divider').oninput=e=>{
  split=Number(e.target.value);$('#split-line').style.left=split+'%';requestDraw();
};
$('#divider').onchange=()=>navigate('#'+mapState());
$('#display').onclick=()=>{atlasMenu.closeMenus();displayPanel(openModal,()=>{setLens(lens);atlasMenu.refresh();});};
$('#restore-ui').onclick=()=>{document.body.classList.remove('clean');canvas.focus();};
window.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('clean')){
    event.stopImmediatePropagation();$('#restore-ui').click();
  }
},true);
function switchLens(next){
  if(!artWorld)return;
  if(growthExplorer)closeGrowthExplorer();
  if(next===lens)return;
  const currentPlace=cityFocus?.model.place;
  if(next==='city-detail'){openLocalCity(cityAreas.includes(currentPlace?.name)?currentPlace.name:localCity);return;}
  const leaveLocal=lens==='city-detail';
  if(next==='landcover' && currentPlace){focusCover(currentPlace);return;}
  const region=selectedRegion || cityFocus?.model.region;
  if(!$('#detail').hidden || coverFocus)closeDetail();
  setLens(next);
  if(leaveLocal)reset();
  if(region && municipalLenses[next])showRegion(region);
}
function searchablePlaces(){
  return artWorld?[...data.centres,...kosovoCities,...data.farms,...naturalWonders,...data.wonders,
    ...cityDetail.settlements,...data.otherSettlements,...data.industry,...data.profiles]:[];
}
bindSearch($('#search'),$('#results'),searchablePlaces,selectPlace);
const modal=$('#modal');$('#modal>.close').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
function openModal(html){$('#modal-body').innerHTML=html;modal.showModal();}
function sources(){openModal(`<div class="eyebrow">SERBIA CIV</div><h2>Atlas almanac</h2><p>Serbia Civ is an explorable, Civilization-inspired atlas. It draws on the MIT-licensed hex grid, terrain and city art, and City View components of <a href="https://karpathy.ai/usaciv/" target="_blank" rel="noreferrer">Andrej Karpathy’s USA Civ</a>. Each layer identifies its data source and geographic coverage.</p><p><a href="readme.html">Atlas guide and screenshots</a></p><h3>Where the data comes from</h3><p>Inside cities uses Eurostat GISCO’s 2022 municipal outlines for Belgrade and Niš. © EuroGeographics for the administrative boundaries. <a href="https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units">GISCO reuse terms</a>. Novi Sad settlement counts come from the <a href="https://publikacije.stat.gov.rs/G2023/Pdf/G20234003.pdf#page=110">2022 RZS census</a>. Locations come from GeoNames (CC BY 4.0) and Wikidata (CC0).</p><p><a href="https://esa-worldcover.org/en/data-access">ESA WorldCover 2021 v200</a> classifies the surface from 10 m satellite observations. The map uses the most frequent class in each ten-by-ten block of source pixels. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p><p>Citizen figures use all eleven published occupation categories, including unknown occupations, from the <a href="https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US">RZS 2022 census occupation table</a>. The 28 city seats cover the RZS reporting area. The <a href="https://www.stat.gov.rs/en-us/oblasti/registar-prostornih-jedinica-i-gis/administrativno-teritorijalna-podela-i-nstj-nivoi-1-2-3/">official administrative register</a> lists 29 cities including Priština, outside this census coverage.</p><p>The map also shows the seats of all 117 municipalities in the RZS reporting area. Seat coordinates come from GeoNames. Roads and railways at closer zooms are generalized Natural Earth 1:10m routes.</p><p>Additional settlements from <a href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0). Municipal polygons from <a href="data/boundaries.geojson">geoBoundaries SRB ADM2, 2017</a>, © OpenStreetMap contributors, ODbL 1.0. Industry and municipal statistics link to their sources on each record.</p><div class="source-row"><a href="https://popis2022.stat.gov.rs/sr-Latn/popisni-podaci-eksel-tabele" target="_blank" rel="noreferrer">Republički zavod za statistiku — Census 2022</a><small>National total: 6,647,003 from the final 2022 census. All 28 city populations use the separate RZS 2022 annual-average estimates (release G20231179, Table 4). These describe administrative city areas including surrounding settlements; they are not census settlement counts.</small><a href="https://publikacije.stat.gov.rs/G2023/HtmlE/G20231179.html" target="_blank" rel="noreferrer">City estimates: RZS Table 4 ↗</a></div><div class="source-row"><a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth · public domain</a><small>1:10m country boundaries, rivers and seven city locations. Eighteen locations are curated approximations. The seats of Pančevo, Loznica and Prokuplje come from GeoNames.</small></div><div class="source-row"><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Mapzen Terrain Tiles · open elevation data</a><small>Terrarium tiles at zoom 7. Each hex uses a single raster pixel at its center, approximately 0.9 km resolution here. Elevation is not a hex mean. Contains SRTM and other open terrain sources; see the linked dataset’s attribution.</small></div><div class="source-row"><a href="https://whc.unesco.org/en/statesparties/rs" target="_blank" rel="noreferrer">UNESCO World Heritage Centre</a><small>Component records link to their UNESCO property. Each designation appears on its place card.</small></div><div class="source-row"><a href="https://ec.europa.eu/eurostat/databrowser/view/nama_10_gdp/default/table?lang=en" target="_blank" rel="noreferrer">Eurostat · national accounts</a><small>GDP at current prices and real annual growth: nama_10_gdp. GDP per person: nama_10_pc. The advisor also includes inflation, labour force indicators and gross fixed capital formation. Serbia (RS), 2022–2025; 2024 and 2025 flagged provisional in this snapshot. Retrieved 11 December 2026. National figures are not allocated to cities or hexes.</small></div><h3>Municipal resources and growth</h3><p>The Explorer links the USA Civ scatter plot to RZS earnings and registered employment by residence, 2022–2025. Farm emblems use nine products from the <a href="https://popispoljoprivrede.stat.gov.rs/en-US/tabele/">2023 agricultural census</a>. The workplace lens links <a href="https://www.stat.gov.rs/en-US/vesti/20240719-dnevne-migracije">2022 census commuting tables</a> to the municipal map. The tourism lens uses RZS monthly registered stays and identifies which places have a verified visitor-origin breakdown. Natural wonders use the <a href="https://publikacije.stat.gov.rs/G2025/pdf/G20252058.pdf#page=291">RZS national parks table</a>. Each place card links its underlying source.</p><h3>How to read this world</h3><p>The grid uses 4 km radius hexes and a local equirectangular approximation. Terrain classes follow elevation thresholds. Terrain colours show the 2021 satellite classification. Game trees and city emblems are symbols. The Land cover lens shows the underlying classification and reports a sample when you select a point. No GDP, employment or resource yields have been invented.</p><p>${statusExplanation} The map traces the extent claimed by Serbia and marks the shared boundary with dashes. RZS did not conduct the 2022 census in Kosovo. ${statusSources}</p><p>On a touchscreen, drag with one finger to pan, pinch with two fingers to zoom, and tap a city or hex to inspect it. With a mouse, drag to pan and scroll to zoom. Press / to search or L to choose a lens. Terrain and your three recent lenses appear in the bottom dock. Choose Advisors for the Economy advisor, Explorer or place directory. Escape closes the open menu or place card.</p><small>Dataset assembled 11 December 2026 · <a href="vendor/LICENSE">Original code license</a></small>`);}
$('#territory-key').onclick=()=>openModal('<div class="eyebrow">BOUNDARIES</div><h2>Kosovo i Metohija</h2><p>'+statusExplanation+'</p><p>The solid outer line follows the territory claimed by Serbia. The dashed line marks the disputed boundary. RZS municipal statistics cover the area surveyed in the 2022 census.</p><p>'+statusSources+'</p>');

function explorer(){if(!data)return;openModal('<div class="eyebrow">SERBIA CIV</div><h2>Place directory</h2><p>Select a place to locate it on the map. City and town population figures cover the whole administrative area, including surrounding settlements. RZS annual-average estimates, 2022; these are not census counts.</p><label>Show <select id="explorer-type"><option value="centres">Cities and towns · population</option><option value="cities">Administrative cities only</option><option value="settlements">Settlement gazetteer</option><option value="profiles">Municipalities · employment</option><option value="plants">Power stations · mapped MW</option><option value="mines">Mines · commodity</option><option value="wonders">Cultural wonders</option><option value="farms">Agricultural resources</option><option value="parks">National parks</option></select></label> <label>Sort <select id="explorer-sort"><option value="pop">Population</option><option value="name">Name</option><option value="elevation">Elevation</option></select></label><div id="explorer-table"></div>');const render=()=>{const type=$('#explorer-type').value,sort=$('#explorer-sort').value,places=type==='centres'?[...data.centres,...kosovoCities]:[...data[type]];const primary=$('#explorer-sort option[value=pop]');primary.textContent=({plants:'Mapped output',mines:'Commodity',profiles:'Employment',cities:'Population',centres:'Population',settlements:'Gazetteer rank',wonders:'Designation',farms:'Resource',parks:'Designation'})[type];const elev=p=>{if(!Number.isFinite(p.lon))return null;const a=project(p.lon,p.lat);return data.cells[grid.cellAt(...a)]?.e||0;};places.sort(sort==='name'?(a,b)=>a.name.localeCompare(b.name):sort==='elevation'?(a,b)=>elev(b)-elev(a):(a,b)=>type==='mines'?(a.commodity||'').localeCompare(b.commodity||''):type==='farms'?a.label.localeCompare(b.label):type==='parks'?a.year-b.year:type==='wonders'?a.tag.localeCompare(b.tag):(b.employment||b.capacityMW||b.population||b.rank||0)-(a.employment||a.capacityMW||a.population||a.rank||0));$('#explorer-table').innerHTML=`<table><thead><tr><th>PLACE</th><th>${(type==='cities'||type==='centres')?'ESTIMATE · 2022':type==='profiles'?'EMPLOYMENT':type==='plants'?'OUTPUT · MW':type==='mines'?'COMMODITY':type==='farms'?'RESOURCE':type==='parks'?'DESIGNATED':'TYPE'}</th><th>HEX ELEV.</th></tr></thead><tbody>${places.map((p,i)=>`<tr><td><button data-place="${i}">${esc(p.name)}</button></td><td>${(type==='cities'||type==='centres')?(p.hasStatistics===false?'No data':fmt(p.population)):type==='profiles'?fmt(p.employment):type==='plants'?fmt(p.capacityMW):type==='mines'?esc(p.commodity||'Unspecified'):type==='farms'?esc(p.label):type==='parks'?esc(p.year):esc(p.tag||p.kind)}</td><td>${p.hasStatistics===false?'—':elev(p)==null?'—':fmt(elev(p))+' m'}</td></tr>`).join('')}</tbody></table>`;document.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{modal.close();selectPlace(places[Number(b.dataset.place)]);});};$('#explorer-type').onchange=render;$('#explorer-sort').onchange=render;render();}

let pendingEconomy;
async function showEconomy(){
  if(!data?.economy)return;
  if(growthExplorer)closeGrowthExplorer();
  const state=new URLSearchParams(location.hash.slice(1));
  state.set('advisor','economy');navigate('#'+state);
  if(data.economyIndicators){openEconomy(openModal,data.economy,data.economyIndicators);return;}
  openModal('<h2>Serbia’s economy</h2><p id="loading-economy">Loading Eurostat indicators…</p>');
  const pendingMessage=$('#loading-economy');
  try {
    pendingEconomy ??= fetch('data/economy-indicators.json').then(response=>{
      if(!response.ok)throw Error('Economy data unavailable');
      return response.json();
    });
    data.economyIndicators=await pendingEconomy;
    if(modal.open && pendingMessage.isConnected)openEconomy(openModal,data.economy,data.economyIndicators);
  } catch {
    pendingEconomy=null;pendingMessage.textContent='Could not load the indicators. Reopen the advisor to retry.';
  }
}
modal.addEventListener('close',()=>{
  const state=new URLSearchParams(location.hash.slice(1));
  if(state.get('advisor')==='economy'){
    for(const key of ['advisor','view','year','a','b'])state.delete(key);
    navigate('#'+state);
  }
});
function viewState(){
  const state=mapState();
  saveCamera(state,cam,W,H);
  return state;
}
function shareView(){
  const model=cityFocus?.model;
  $('#download-card').hidden=!model;
  const metrics=[lens,other].filter(id=>municipalLenses[id]);
  const title=metrics.length?metrics.map(id=>municipalLenses[id].label+' · '+lensPeriod(id)).join('  /  '):$('#legend-title').textContent;
  $('#download-map').onclick=()=>downloadView(canvas,title,'Serbia Civ · RZS · Natural Earth · ESA WorldCover 2021 · Mapzen · See Almanac for layer credits',null,metrics.map(id=>municipalLenses[id]));
  $('#download-card').onclick=()=>downloadView(canvas,model.place.name+' · '+model.region.name,'RZS · Administrative area · 2022 and 2025   |   ESA WorldCover 2021 · Natural Earth · Mapzen',model,[]);
  return location.href.split('#')[0]+'#'+viewState();
}
Object.assign(municipalLenses,timelineLenses);
$('#rankings').onclick=()=>{atlasMenu.closeMenus();openRankings(data,{selectPlace,openModal});};
const atlasMenu=createAtlasMenu({shareView,preview:el=>previewMaps(el,data,{borders:artWorld.borders,cover:landCover,project}),chooseLens:switchLens,showEconomy,showExplorer:openGrowthExplorer,showDirectory:()=>{if(growthExplorer)closeGrowthExplorer();explorer();},showSources:sources});
window.addEventListener('keydown',e=>{if(e.key==='Escape' && !modal.open){if(growthExplorer){closeGrowthExplorer();return;}closeDetail();$('#results').hidden=true;}if(e.key==='/'&&!modal.open&&document.activeElement.tagName!=='INPUT'){e.preventDefault();(growthExplorer?$('#gx-search'):$('#search')).focus();}if(document.activeElement===canvas){if(e.key==='+'||e.key==='=')zoom(1.2);if(e.key==='-')zoom(1/1.2);const dir={ArrowLeft:[30,0],ArrowRight:[-30,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.key];if(dir){e.preventDefault();cam.x+=dir[0];cam.y+=dir[1];requestDraw();}}});
try{const [response,cover]=await Promise.all([fetch('data/atlas.json'),loadLandCover(project,requestDraw)]);landCover=cover;if(!response.ok)throw Error(`Data request failed (${response.status})`);data=await response.json();await loadLayers(data,project);data.wonders.push(...landmarks);palette();
const initial=new URLSearchParams(location.hash.slice(1));
const [farms,,localDetail]=await Promise.all([loadFarmResources(data),loadEconomicGeography(data),loadCityDetail(data,project)]);
cityDetail=localDetail;
await setupTimeline(data,municipalLenses);
const annualById=new Map(data.municipalEconomy.areas.map(a=>[a.id,a]));
for(const p of data.profiles)if(p.localPath)p.annual=annualById.get(p.id);
if(cityAreas.includes(initial.get('area')))localCity=initial.get('area');
data.farms=farms;data.parks=naturalWonders;
setGrowthPeriod(data,Number(initial.get('from')),Number(initial.get('to')));
if(Object.hasOwn(farmCategories,initial.get('resource')))farmCategory=initial.get('resource');
const initialMonth=Number(initial.get('month'));if(initialMonth>=1&&initialMonth<=12&&Number.isInteger(initialMonth))tourMonth=initialMonth;
if(['total','domestic','foreign'].includes(initial.get('group')))tourGroup=initial.get('group');
grid=makeGrid(data.grid);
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
artWorld={grid,borders:territoryPaths(data.countries,project),cityByCell,townByCell,
 routes:prepareTransport(data.transport,project),stateColor:[[64,92,77]],raw:{owner:data.cells.map(c=>c.o?0:-2)}};
overview=createOverview($('#overview'),{atlas:data,landCover,borders:artWorld.borders,project,onJump:(x,y)=>{
  if(!$('#detail').hidden)closeDetail();
  coverFocus=null;cam.x=W/2-x*cam.s;cam.y=H/2-y*cam.s;requestDraw();
}});
data.previewElevation=data.cells.flatMap((p,i)=>p.o?[{x:grid.cx(i),y:grid.cy(i),color:'hsl('+(105-75*Math.min(1,p.e/1800))+' 30% '+(73-27*Math.min(1,p.e/1800))+'%)'}]:[]);
data.previewCities=cityAreas;
registerPlaces([...data.centres,...data.profiles,...data.settlements,...cityDetail.settlements,...kosovoCities]);
atlasMenu.enable(data);
initLanguage(requestDraw);
$('#loading').remove();resize();const params=new URLSearchParams(location.hash.slice(1));
const openLensMenu=params.get('menu')==='lenses';
if(params.has('menu')){params.delete('menu');navigate('#'+params);}
setLens(Object.hasOwn(mapNotes,params.get('lens'))||Object.hasOwn(municipalLenses,params.get('lens'))?params.get('lens'):'terrain');if(lens==='city-detail'){frameLocal();if(localCity==='Novi Sad' && !params.has('place')){const mode=params.get('grid');if(mode==='1km'||mode==='estimate')showPopulationLayer(mode==='1km'?'census':'estimate');}}const place=[...data.centres,...kosovoCities,...data.farms,...naturalWonders,...data.wonders,...cityDetail.settlements,...data.settlements,...data.industry,...data.profiles].find(p=>params.has('place') && (normalize(p.name)===normalize(params.get('place'))||p.kind==='farm'&&normalize(p.municipality)===normalize(params.get('place')))&&(!params.get('kind')||p.kind===params.get('kind'))&&(!params.get('id')||String(p.id)===params.get('id')));if(place){
  const municipality=municipalLenses[lens] && place.region;
  selectPlace(municipality || place);
}if(params.get('advisor')==='explorer')openGrowthExplorer();else if(params.get('advisor')==='economy')showEconomy();else if(openLensMenu)atlasMenu.openCatalogue();window.addEventListener('resize',resize);
  if(municipalLenses[lens]&&Object.hasOwn(municipalLenses,params.get('compare'))&&params.get('compare')!==lens){
    other=params.get('compare');
    if(other==='tourism')ensureTourism();
    $('#divider').value=params.get('split')??50;
    $('#divider').oninput({target:$('#divider')});updateComparison();
  }
  if(cityFocus){
    [...document.querySelectorAll('[data-city-section]')].find(b=>b.dataset.citySection===params.get('tab'))?.click();
    if(params.get('trend')==='employed')$('[data-trend=employed]')?.click();
  }
  motion.cancel({...cam});
  restoreCamera(params,cam,W,H);
  navigate('#'+viewState());
  discover({data,openModal,selectPlace,switchLens,closeDetail,menu:atlasMenu,reset,viewState,first:!initial.size});
  startHistory();requestDraw();
  let timer;
  const settle=()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>history.replaceState(null,'','#'+viewState()),380);
  };
  for(const event of ['wheel','pointerup','keyup','change','click'])document.addEventListener(event,settle);
}catch(e){($('#loading')||$('#detail')).textContent='The atlas could not load. Please refresh to try again.';console.error(e);}
