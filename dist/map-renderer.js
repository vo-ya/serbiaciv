import {placeName,translate} from './language.js';
import {drawCommuters} from './profiles.js';
import {display,paintLayers,drawContext} from './map-display.js';
import {naturalWonders} from './natural-wonders.js';
import {drawDiscoveryPlaces} from './discovery-places.js';
import {drawKosovoCities} from './kosovo-cities.js';
import {drawTerritory} from './territory.js?v=47cd5ae719';
import {mapDetail,drawTransport} from './map-detail.js';
import {drawIcon,hasIcon} from './usaciv/icons.js';
import {municipalLenses} from './municipal-lenses.js?v=3f6f2e278e';
import {drawMappedTree} from './usaciv/render/art/terrain.js?v=07dbc195d9';
import {drawBanners} from './usaciv/render/banners.js';
import {drawCityTile} from './usaciv/render/art/city.js';
import {drawDistricts} from './city-plaques.js';
import {drawGridCells,drawCityBoundaries,drawLocalPlaces} from './city-detail.js?v=d93afac550';

const $=selector=>document.querySelector(selector);
export function renderMap({ctx,canvas,dpr,W,H,cam,project,screen,grid,data,artWorld,landCover,overview,lens,
  selected,selectedRegion,selectedLocation,cityFocus,coverFocus,localCity,cityDetail,activeCell,
  displayedGrid,gridLayers,hovered,other,split,growthExplorer,highlightedIds,highlightedId,farmCategory,ensureFarms}){
  function hex(x,y,r){ctx.beginPath();for(let k=0;k<6;k++){const a=(60*k-30)*Math.PI/180;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();}
  function pathGeo(g){const ps=g.type==='MultiPolygon'?g.coordinates:g.type==='Polygon'?[g.coordinates]:[];ctx.beginPath();for(const p of ps)for(const r of p){r.forEach((v,i)=>{const a=project(...v);i?ctx.lineTo(...a):ctx.moveTo(...a)});ctx.closePath();}}


   ctx.setTransform(dpr,0,0,dpr,0,0);
   ctx.fillStyle='#dce3cd';ctx.fillRect(0,0,W,H);
   ctx.save();ctx.translate(cam.x,cam.y);ctx.scale(cam.s,cam.s);
   const r=grid.R, detail=mapDetail(r*cam.s);
   const view={left:-cam.x/cam.s,top:-cam.y/cam.s,right:(W-cam.x)/cam.s,bottom:(H-cam.y)/cam.s,scale:cam.s};
   const mappedCover=['terrain','cities','city-detail','landcover','heritage','industry','farms','parks','museums','brutalism','memorials'].includes(lens);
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
  if (['terrain','cities','industry'].includes(lens)&&detail.roadRank){
    const visible=r=>r.kind==='rail'?display.rail:display.roads;
    if(display.context){
      if(!artWorld.nearby)artWorld.ensureRegional();
      else{
        ctx.save();ctx.globalAlpha=.6;
        drawTransport(ctx,artWorld.nearby.filter(visible),detail,cam.s);
        ctx.restore();
      }
    }
    drawTransport(ctx,artWorld.routes.filter(visible),detail,cam.s);
  }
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
  ctx.font='italic 14px Georgia';ctx.fillStyle='#53604aa3';ctx.textAlign='center';
  const countries=[['Hungary',19.68,46.49],['Romania',22.55,45.2],['Bulgaria',23.42,43.4],
    ['Bosnia and Herzegovina',18.3,44.4],['Montenegro',19.4,42.7],['North Macedonia',21.9,41.74],
    ['Croatia',18.55,45.25],['Albania',19.9,41.98]];
  for(const [country,lon,lat] of countries){
    const [x,y]=screen(...project(lon,lat));
    const text=translate(country).toUpperCase(),half=ctx.measureText(text).width/2;
    if(x-half>3&&x+half<W-3&&y>14&&y<H-62)ctx.fillText(text,x,y);
  }
  const markers=[];
  const [kx,anchorY]=screen(...project(20.89,42.58));
  // At overview scale the regional label sits below the cluster of city symbols.
  const ky=anchorY+(cam.s<3 ? 18+cam.s*22 : 0);
  const statusVisible=kx>0 && kx<W && ky>10 && ky<H-15 && !cityFocus;
  const statusBox={x:kx-62,y:ky-13,w:124,h:29};
  if(statusVisible) {
    ctx.save();ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=3;
    ctx.strokeStyle='#f7f2df';ctx.fillStyle='#493c2e';
    ctx.font='600 13px Georgia';ctx.strokeText(placeName('Kosovo i Metohija'),kx,ky);ctx.fillText(placeName('Kosovo i Metohija'),kx,ky);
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
  if(display.context && !cityFocus)drawContext(ctx,(lon,lat)=>screen(...project(lon,lat)),occupied,W,H);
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
    if(lens==='terrain'&&cam.s>=6)ensureFarms();
    if(lens==='farms')places=data.farms.filter(p=>farmCategory==='all'||p.category===farmCategory);
    else if(lens==='parks')places=naturalWonders;
    else places=cam.s>=6?[...naturalWonders,...data.farms]:naturalWonders;
    drawDiscoveryPlaces(ctx,places,{screenPoint:p=>screen(...project(p.lon,p.lat)),width:W,height:H,scale:cam.s,focused:places.includes(selectedLocation)?selectedLocation:null,occupied,markers,dedicated:lens!=='terrain'});
  }
  data.galleries?.[lens]?.draw(ctx,{point:p=>screen(...project(p.lon,p.lat)),width:W,height:H,scale:cam.s,markers,occupied});
  if(lens==='city-detail' && !displayedGrid())drawLocalPlaces(ctx,cityDetail.groups.get(localCity).places,selectedLocation,p=>screen(...project(p.lon,p.lat)),W,H,markers);
  if(lens==='workplace'&&!other)drawCommuters(ctx,data,screen,project,markers,selectedRegion);
  const routeKey=$('#route-key');
  const routeLayer=['terrain','cities','industry'].includes(lens) && !cityFocus;
  routeKey.hidden=!routeLayer || !(display.roads&&detail.roadRank||display.rail&&detail.railRank);
  routeKey.querySelector('.road-key').hidden=!display.roads;
  routeKey.querySelector('.rail-key').hidden=!display.rail||!detail.railRank;
  const distance=cam.s>4?10:50;
  overview?.draw(view);
  $('#scale').textContent=distance+' km';$('.scale-line').style.width=distance*cam.s+'px';
  return markers;
}
