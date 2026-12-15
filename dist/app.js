import {loadGalleries} from './museums.js';
import {galleryTitles} from './art-collection.js';
import {renderMap} from './map-renderer.js';
import {optionalLayer} from './loading.js';
import {initLanguage,registerPlaces} from './language.js';
import {discover} from './discover.js';
import {setupTimeline,timelineState,timelineControls,timelineLenses,timelinePeriod,timelineDetails} from './timeline.js';
import {indicatorDetails,indicators,loadIndicators} from './indicators.js';
import {bindProfile,bindFlows,openRankings} from './profiles.js';
import {navigate,startHistory,restoreCamera,saveCamera} from './navigation.js';
import {downloadView} from './export.js';
import {previewMaps} from './lens-preview.js';
import {cameraMotion} from './camera.js';
const motion=cameraMotion();
import {landmarks} from './landmarks.js';
import {displayPanel,palette,rankSuffix} from './map-display.js';
let hovered=null,other='',split=50;
import {normalize,bindSearch} from './search.js';
import {bindSheet} from './phone.js';
import {bindMapPointers,zoomCamera} from './map-gestures.js?v=93dbb8ba12';
import {createAtlasMenu} from './atlas-menu.js?v=7720836fed';
import {createOverview} from './overview-map.js?v=e8ccde47ce';
import {loadFarmResources,farmCategories,farmDetails} from './farm-resources.js';
import {naturalWonders,parkDetails} from './natural-wonders.js';

import {mountGrowthExplorer} from './growth-explorer.js?v=abd6ff8cdf';
import {growthKeys,setGrowthPeriod,loadEconomicGeography,growthDetail,workplaceDetails} from './economic-geography.js?v=baa9c5d8c3';
import * as tourism from './tourism.js';
import {openEconomy} from './economy.js?v=d42f04976a';
import {kosovoCities} from './kosovo-cities.js';
import {loadLandCover} from './land-cover.js?v=acb2fc090c';
import {territoryPaths,statusExplanation,statusSources} from './territory.js?v=47cd5ae719';
import {placeCentres,prepareTransport} from './map-detail.js';

import {municipalLenses,metricDetail,metricLabel,legendItems} from './municipal-lenses.js?v=3f6f2e278e';

import {districtHexes} from './city-plaques.js';
import {cityAreas,geoCensus,estimateSource,loadCityDetail,fitExtent,gridLegend,prepareGrid,gridReading,cityDetailLegend,localCard,boundaryCredit} from './city-detail.js?v=d93afac550';
import {cityView,cityModel,citizenRow} from './city-view.js?v=cacb8f0253';
let selectedLocation=null, overview;
let growthExplorer=null,highlightedIds=null,highlightedId=null;
let farmCategory='all',tourMonth=1,tourGroup='total',tourPending=null,tourError=false;
const {months}=tourism;
let landCover, coverFocus=null, artWorld, cityFocus=null, atlasCamera=null, selectedRegion=null;
import {loadLayers, provinceForName} from './provinces.js?v=17b0d4f604';
import {makeGrid} from './vendor/hex.js';
const $=s=>document.querySelector(s), canvas=$('#map'), ctx=canvas.getContext('2d');
const fmt=n=>n==null?'Not available':new Intl.NumberFormat('en-GB').format(n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cityDetail={groups:new Map(),settlements:[]},localCity='Belgrade';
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
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=W*dpr;canvas.height=H*dpr;
  if(lens==='city-detail' && cityDetail)frameLocal(selectedLocation);
  else if(cityFocus){
    // Refit the atlas behind City View as well, so a card opens a map in the new viewport.
    reset();
    atlasCamera={...cam};
    atlasMenu.makeRoomForDetail();
    frameCity(selected);
  }else if(coverFocus)focusCover(coverFocus);
  else reset();
}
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
function draw(){
  if(artWorld)markers=renderMap({ctx,canvas,dpr,W,H,cam,project,screen,grid,data,artWorld,landCover,overview,lens,
  selected,selectedRegion,selectedLocation,cityFocus,coverFocus,localCity,cityDetail,activeCell,
  displayedGrid,gridLayers,hovered,other,split,growthExplorer,highlightedIds,highlightedId,farmCategory,ensureFarms});
}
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
let localIntent=0;
function openLocalCity(city){
  if(!cityAreas.includes(city))return;
  if(!cityDetail.groups.has(city)){
    const intent=++localIntent;
    ensureLocal(true).then(ok=>{if(ok&&localIntent===intent)openLocalCity(city);});
    return;
  }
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
 if(p.lens&&data.galleries?.[p.lens]){
   data.galleries[p.lens].open(p,!fly);return;
 }
 if(p.kind==='local-unit'&&!p.localPath&&!cityDetail.groups.size&&fly){
   const intent=++localIntent;
   ensureLocal().then(ok=>{if(intent===localIntent)selectPlace(p,ok&&!!p.localPath);});
   return;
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
     cityFocus.tab='cv-districts';navigate('#'+mapState());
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
    if(!cityFocus)atlasCamera={...cam};
    if(!['cities','terrain','population'].includes(lens))setLens('cities');
    selected=p.cell ?? grid.cellAt(...xy);
    p.cell=selected;

    const model=cityModel(p,region,data.nationalJobs);
    const layout=districtHexes(grid,data.cells,selected,model.districts,artWorld.cityByCell);
    showDetail(cityView(model));
    cityFocus={model,layout,activeDistrict:null};
    bindProfile(model,data,{selectPlace,openModal,switchLens});
    cityFocus.resize=bindSheet($('#detail'),()=>frameCity(selected));
    frameCity(selected);
    $('.cover-link').onclick=()=>focusCover(p);
    bindCitizens();
    if(cityAreas.includes(p.name)){
      const button=document.createElement('button');
      button.type='button';button.className='cover-link local-link';
      button.textContent=p.name==='Novi Sad'?'Explore 16 census settlements':'Explore '+data.profiles.filter(r=>r.parentCity?.replace(/^Grad /,'')===p.name).length+' city municipalities';
      button.onclick=()=>openLocalCity(p.name);
      $('.cover-link').after(button);
    }
    $('#detail .close').setAttribute('aria-label','Return to atlas');
    $('#detail .close').title='Return to atlas';
    for(const btn of document.querySelectorAll('[data-city-section]'))btn.onclick=()=>{
      cityFocus.activeDistrict=null;requestDraw();
      cityFocus.tab=btn.dataset.citySection;
      document.getElementById(cityFocus.tab)?.scrollIntoView({block:'start'});
      navigate('#'+mapState());
    };
    $('.city-scroll').addEventListener('scroll',()=>{
      if(cityFocus)cityFocus.tab=$('.cv-tabs [aria-current=true]')?.dataset.citySection;
    });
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
if(p.kind==='wonder'&&lens!=='heritage')setLens('heritage');if(p.kind==='city'&&['heritage','industry','employment'].includes(lens))setLens('cities');const [x,y]=project(p.lon,p.lat);selected=grid.cellAt(x,y);if(fly){cam.s=Math.max(cam.s,2);cam.x=(W<600?W*.5:W*.53)-x*cam.s;cam.y=H*.38-y*cam.s;}showDetail(`<div class="tag">${p.kind==='wonder'?(p.designation==='landmark'?'CULTURAL LANDMARK':p.designation==='tentative'?'UNESCO TENTATIVE LIST':'WORLD HERITAGE'):'CITY OF SERBIA'}</div><h2>${esc(p.name)}</h2>${p.kind==='wonder'?`<span class="pill">${esc(p.tag)}</span><p>${esc(p.description)}</p><a href="${p.url}" target="_blank" rel="noreferrer">Read the source record ↗</a>`:`<div class="value">${fmt(p.population)}</div><small>${esc(p.source)}</small><a class="source-link" href="${p.sourceUrl}" target="_blank" rel="noreferrer">View RZS source ↗</a><div class="population-bar"><i style="width:${p.men/p.population*100}%"></i></div><div class="sex-labels"><span>Men ${fmt(p.men)}</span><span>Women ${fmt(p.women)}</span></div><hr><div class="tag">THE LAND BENEATH THE CITY</div><p>${relief(data.cells[selected]?.e||0)} · ${fmt(data.cells[selected]?.e)} m at hex center</p>`}<hr><small>${p.lat.toFixed(3)}° N · ${p.lon.toFixed(3)}° E<br>Locations are points; statistics describe the source's geographic unit.</small>${p.kind==='city'&&municipality?municipalDetails(municipality):''}`);
  if(p.kind==='wonder'){
    const gallery=data.galleries?.museums;
    const museum=gallery?.venues.find(v=>v.heritage===p.name);
    if(museum){
      const button=document.createElement('button');
      button.className='city-link';
      button.textContent='Explore museum';
      button.onclick=()=>gallery.open(museum);
      $('#detail a').after(button);
    }
  }
  navigate(`#place=${encodeURIComponent(p.name)}&lens=${lens}`);requestDraw();}
function showRegion(p){
  const metric=municipalLenses[lens];
  const city=data.centres.find(c=>c.region===p);
  const source=lens==='professionals'||lens==='agriculture'
    ? ['RZS census occupations','https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US']
    : lens==='density'?['RZS population estimate',p.populationSourceUrl]:['RZS registered employment',p.sourceUrl];
  const sourceLink=source[1] ? '<a class="source-link" target="_blank" rel="noreferrer" href="'+esc(source[1])+'">'+source[0]+'</a>' : '';
  const period=lensPeriod();
  const extra=indicatorDetails(lens,p)||timelineDetails(lens,p)|| (growthKeys.includes(lens)?growthDetail(data,p):lens==='workplace'?workplaceDetails(data,p):
    lens==='tourism'?(data.tourism?tourism.tourismDetails(p,data.tourism,tourMonth,tourGroup):tourError?'<p>Tourism records could not be loaded.</p>':'<p>Loading tourism records…</p>'):'');
  showDetail('<div class="tag">Municipality · '+esc(period)+'</div><h2>'+esc(p.name)+'</h2>'+
    '<div class="metric-name">'+esc(metric.label)+'</div><strong class="municipal-value">'+esc(metricLabel(lens,p))+'</strong>'+
    ((lens==='tourism'?'<div id="tour-card-controls"></div><div id="tour-card-data">'+extra+'</div>':extra)||'<p>'+esc(metricDetail(lens,p))+'</p>'+sourceLink)+(city?'<button class="city-link">Open City View</button>':'')+municipalDetails(p));
  selectedRegion=p;
  if(indicators[lens] && !metric.regional && !metric.categorical && Number.isFinite(p.metrics[lens])){
    const button=document.createElement('button');
    button.className='hud-button indicator-rank';
    button.textContent='National rankings'+rankSuffix(data.provinces,lens,p);
    button.onclick=()=>openRankings(data,{selectPlace,openModal},lens,p);
    $('.municipal-value').after(button);
  }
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
  if(i<0 && !region && !marker){tooltip.hidden=true;return;}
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
  brutalism:'Select a city to see its buildings. Zoom in for individual locations.',
  memorials:'Select a photograph to explore a memorial and its history.',
  museums:'Select a frame to browse a city. Zoom in for individual museums.',
  'city-detail':'Select a municipality or census settlement.',
  farms:'Select an emblem to see the 2023 agricultural census figures for its municipality.',
  parks:'Select a national park to explore its landscape, protected area and designation.',
  landcover:'Select a point for its 2021 satellite land cover and the mix across its hex.',
  terrain:'Ridges are shaded from the northwest. Zoom in for woodland and 200 m elevation contours.', elevation:'Height above sea level at each hex centre.',
  cities:'Explore city and town seats. Zoom in for more names or search for any place.', industry:'Explore power stations and mineral resources.',
  heritage:'UNESCO sites and selected cultural landmarks.', population:'Circle area represents the 2022 population of each city or municipality.'
};
function lensPeriod(metric=lens){
  if(indicators[metric])return String(indicators[metric].year);
  if(timelinePeriod(metric))return timelinePeriod(metric);
  if(growthKeys.includes(metric))return data.growthPeriod.join('–');
  if(metric==='tourism')return [months[tourMonth-1],data.tourism?.year].filter(Boolean).join(' ');
  return '2022';
}

function mapState(overrides={},clean=false){
  const state=new URLSearchParams(clean?'':location.hash.slice(1));
  state.set('lens',lens);
  for(const key of [...state.keys()])if(key==='art'||key==='site'||key==='gallery'||key.startsWith('art-'))state.delete(key);
  data?.galleries?.[lens]?.write(state);
  for(const key of ['camera','compare','split','tab','trend','id','district'])state.delete(key);
  state.delete('year');
  state.delete('base');state.delete('otherYear');
  for(const [k,v] of Object.entries(timelineState(lens,other)))state.set(k,v);
  if(other){state.set('compare',other);state.set('split',split);}
  if(cityFocus){
    if(cityFocus.activeDistrict)state.set('district',cityFocus.activeDistrict);
    const section=cityFocus.tab||$('.cv-tabs [aria-current=true]')?.dataset.citySection;
    if(section&&section!=='cv-overview')state.set('tab',section);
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
  if(!data.municipalEconomy.areas.length){openModal('<h2>Employment series unavailable</h2>');return;}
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
  tourPending=tourism.loadTourism(data).then(dataset=>{
    data.tourism=dataset;tourism.applyTourism(data,dataset,tourMonth,tourGroup);
    if(lens==='tourism'){setLens(lens);if(selectedRegion)showRegion(selectedRegion);}
    else if(other==='tourism'){updateComparison();if(selectedRegion)showRegion(selectedRegion);requestDraw();}
  }).catch(()=>{
    tourError=true;
    if(lens==='tourism'){renderLensControls();if(selectedRegion)showRegion(selectedRegion);}
  }).finally(()=>{tourPending=null;});
}

function renderLensControls(){
  const controls=$('#lens-controls');
  controls.replaceChildren();
  controls.hidden=false;
  const gallery=data.galleries?.[lens];
  $('#gallery-button').hidden=!gallery;
  $('#gallery-button').onclick=()=>gallery?.browse();
  if(galleryTitles[lens]){
    if(gallery)gallery.mount(controls);else controls.textContent='Collection unavailable';
    return;
  }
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
    syncTourismControls();updateComparison();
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
  localIntent++;
  if(l==='farms')ensureFarms();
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
    const title={...galleryTitles,'city-detail':localCity+' · '+(localCity==='Novi Sad'?'census settlements':'city municipalities'),farms:'Farm resources · RZS 2023',parks:'Natural wonders · National parks',terrain:'Terrain · WorldCover 2021',landcover:'Land cover · WorldCover 2021',cities:'Cities and towns',industry:'Industry',elevation:'Elevation · metres',heritage:'Cultural heritage',population:'Population · RZS 2022 estimate'};
    $('#legend-title').textContent=(title[l]||'Terrain').toUpperCase();
    const items={
      brutalism:'<span>Numbers show buildings in each city.</span>',
      memorials:'<span>Second World War memorials</span>',
      museums:'<span>Numbers show museums in each city.</span>',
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
  localIntent++;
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
function refreshIndex(){
  if($('#search').value&&!$('#results').hidden)$('#search').oninput();
  requestDraw();
}
const ensureFarms=optionalLayer('Farm resources',async()=>{data.farms=await loadFarmResources(data);},refreshIndex);
const ensureLocal=optionalLayer('Inside cities',async()=>{
  cityDetail=await loadCityDetail(data,project);
  for(const p of data.profiles)if(p.localPath)p.annual=data.municipalEconomy.areas.find(a=>a.id===p.id);
  registerPlaces(cityDetail.settlements);
},refreshIndex);
$('#search').addEventListener('focus',()=>{if(artWorld){ensureFarms();ensureLocal();}});
function searchablePlaces(){
  return artWorld?[...data.centres,...kosovoCities,...data.farms,...naturalWonders,...data.wonders,
    ...cityDetail.settlements,...data.otherSettlements,...data.industry,...data.profiles,
    ...data.galleries?.museums?.venues||[],...Object.values(data.galleries||{}).flatMap(g=>g.works)]:[];
}
bindSearch($('#search'),$('#results'),searchablePlaces,selectPlace);
const modal=$('#modal');$('#modal>.close').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
function openModal(html){$('#modal-body').innerHTML=html;modal.showModal();modal.scrollTop=0;}
function sources(){openModal(`<div class="eyebrow">SERBIA CIV</div><h2>Atlas almanac</h2><p>Serbia Civ is an explorable, Civilization-inspired atlas. It draws on the MIT-licensed hex grid, terrain and city art, and City View components of <a href="https://karpathy.ai/usaciv/" target="_blank" rel="noreferrer">Andrej Karpathy’s USA Civ</a>. Each layer identifies its data source and geographic coverage.</p><p><a href="readme.html">Atlas guide and screenshots</a></p><h3>Where the data comes from</h3><p>Inside cities uses Eurostat GISCO’s 2022 municipal outlines for Belgrade, Niš, Užice, Požarevac and Vranje. © EuroGeographics for the administrative boundaries. <a href="https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units">GISCO reuse terms</a>. Novi Sad settlement counts come from the <a href="https://publikacije.stat.gov.rs/G2023/Pdf/G20234003.pdf#page=110">2022 RZS census</a>. Locations come from GeoNames (CC BY 4.0) and Wikidata (CC0).</p><p><a href="https://esa-worldcover.org/en/data-access">ESA WorldCover 2021 v200</a> classifies the surface from 10 m satellite observations. The map uses the most frequent class in each ten-by-ten block of source pixels. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p><p>Citizen figures use all eleven published occupation categories, including unknown occupations, from the <a href="https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US">RZS 2022 census occupation table</a>. The 28 city seats cover the RZS reporting area. The <a href="https://www.stat.gov.rs/en-us/oblasti/registar-prostornih-jedinica-i-gis/administrativno-teritorijalna-podela-i-nstj-nivoi-1-2-3/">official administrative register</a> lists 29 cities including Priština, outside this census coverage.</p><p>The map also shows the seats of all 117 municipalities in the RZS reporting area. Seat coordinates come from GeoNames. Roads and railways at closer zooms are generalized Natural Earth 1:10m routes.</p><p>Additional settlements from <a href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0). Municipal polygons from <a href="data/boundaries.geojson">geoBoundaries SRB ADM2, 2017</a>, © OpenStreetMap contributors, ODbL 1.0. Industry and municipal statistics link to their sources on each record.</p><div class="source-row"><a href="https://popis2022.stat.gov.rs/sr-Latn/popisni-podaci-eksel-tabele" target="_blank" rel="noreferrer">Republički zavod za statistiku — Census 2022</a><small>National total: 6,647,003 from the final 2022 census. All 28 city populations use the separate RZS 2022 annual-average estimates (release G20231179, Table 4). These describe administrative city areas including surrounding settlements; they are not census settlement counts.</small><a href="https://publikacije.stat.gov.rs/G2023/HtmlE/G20231179.html" target="_blank" rel="noreferrer">City estimates: RZS Table 4 ↗</a></div><div class="source-row"><a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth · public domain</a><small>1:10m country boundaries, rivers and seven city locations. Eighteen locations are curated approximations. The seats of Pančevo, Loznica and Prokuplje come from GeoNames.</small></div><div class="source-row"><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Mapzen Terrain Tiles · open elevation data</a><small>Terrarium tiles at zoom 7. Each hex uses a single raster pixel at its center, approximately 0.9 km resolution here. Elevation is not a hex mean. Contains SRTM and other open terrain sources; see the linked dataset’s attribution.</small></div><div class="source-row"><a href="https://whc.unesco.org/en/statesparties/rs" target="_blank" rel="noreferrer">UNESCO World Heritage Centre</a><small>Component records link to their UNESCO property. Each designation appears on its place card.</small></div><div class="source-row"><a href="https://ec.europa.eu/eurostat/databrowser/view/nama_10_gdp/default/table?lang=en" target="_blank" rel="noreferrer">Eurostat · national accounts</a><small>GDP at current prices and real annual growth: nama_10_gdp. GDP per person: nama_10_pc. The advisor also includes inflation, labour force indicators and gross fixed capital formation. Serbia (RS), 2022–2025; 2024 and 2025 flagged provisional in this snapshot. Retrieved 11 December 2026. National figures are not allocated to cities or hexes.</small></div><h3>Municipal resources and growth</h3><p>The Explorer links the USA Civ scatter plot to RZS earnings and registered employment by residence, 2022–2025. Farm emblems use nine products from the <a href="https://popispoljoprivrede.stat.gov.rs/en-US/tabele/">2023 agricultural census</a>. The workplace lens links <a href="https://www.stat.gov.rs/en-US/vesti/20240719-dnevne-migracije">2022 census commuting tables</a> to the municipal map. The tourism lens uses RZS monthly registered stays and identifies which places have a verified visitor-origin breakdown. Natural wonders use the <a href="https://publikacije.stat.gov.rs/G2025/pdf/G20252058.pdf#page=291">RZS national parks table</a>. Each place card links its underlying source.</p><h3>How to read this world</h3><p>The grid uses 4 km radius hexes and a local equirectangular approximation. Terrain classes follow elevation thresholds. Terrain colours show the 2021 satellite classification. Game trees and city emblems are symbols. The Land cover lens shows the underlying classification and reports a sample when you select a point. No GDP, employment or resource yields have been invented.</p><p>${statusExplanation} The map traces the extent claimed by Serbia and marks the shared boundary with dashes. RZS did not conduct the 2022 census in Kosovo. ${statusSources}</p><p>On a touchscreen, drag with one finger to pan, pinch with two fingers to zoom, and tap a city or hex to inspect it. With a mouse, drag to pan and scroll to zoom. Press / to search or L to choose a lens. Terrain and your three recent lenses appear in the bottom dock. Choose Advisors for the Economy advisor, Explorer or place directory. Escape closes the open menu or place card.</p><small>Dataset assembled 11 December 2026 · <a href="vendor/LICENSE">Original code license</a></small>`);}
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
    for(const key of ['advisor','view','advisorYear','series','a','b'])state.delete(key);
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
  const title=metrics.length?metrics.map(id=>[municipalLenses[id].label,indicators[id]?.unit,lensPeriod(id)].filter(Boolean).join(' · ')).join('  /  '):$('#legend-title').textContent;
  const sources=metrics.flatMap(id=>indicators[id]?.sources.map(([name])=>name)??[]);
  const credits=sources.length ? 'Serbia Civ · '+[...new Set(sources)].join(' · ')+' · See Almanac for layer credits'
    : 'Serbia Civ · RZS · Natural Earth · ESA WorldCover 2021 · Mapzen · See Almanac for layer credits';
  $('#download-map').onclick=()=>downloadView(canvas,title,credits,null,metrics.map(id=>municipalLenses[id]),{split});
  $('#download-card').onclick=()=>downloadView(canvas,model.place.name+' · '+model.region.name,'RZS · Administrative area · 2022 and 2025   |   ESA WorldCover 2021 · Natural Earth · Mapzen',model,[],{centre:screen(grid.cx(selected),grid.cy(selected))});
  return location.href.split('#')[0]+'#'+viewState();
}
Object.assign(municipalLenses,timelineLenses);
$('#rankings').onclick=()=>{atlasMenu.closeMenus();openRankings(data,{selectPlace,openModal});};
function previewCatalogue(el){
  const paint=()=>previewMaps(el,data,{borders:artWorld.borders,cover:landCover,project});
  paint();
  if(!data.farms.length)ensureFarms().then(ok=>{if(ok)paint();});
  if(!data.tourism&&!tourPending&&!tourError){ensureTourism();tourPending?.then(paint);}
}
const atlasMenu=createAtlasMenu({shareView,preview:previewCatalogue,chooseLens:switchLens,showEconomy,showExplorer:openGrowthExplorer,showDirectory:async()=>{if(growthExplorer)closeGrowthExplorer();await Promise.all([ensureFarms(),ensureLocal()]);explorer();},showSources:sources});
window.addEventListener('keydown',e=>{if(e.key==='Escape' && !modal.open){if(growthExplorer){closeGrowthExplorer();return;}closeDetail();$('#results').hidden=true;}if(e.key==='/'&&!modal.open&&document.activeElement.tagName!=='INPUT'){e.preventDefault();(growthExplorer?$('#gx-search'):$('#search')).focus();}if(document.activeElement===canvas){if(e.key==='+'||e.key==='=')zoom(1.2);if(e.key==='-')zoom(1/1.2);const dir={ArrowLeft:[30,0],ArrowRight:[-30,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.key];if(dir){e.preventDefault();cam.x+=dir[0];cam.y+=dir[1];requestDraw();}}});
function retryAtlas(message){
  const panel=$('#loading')||document.createElement('div');
  $('main').inert=false;panel.classList.remove('loading-progress');panel.id='loading';panel.textContent=message+' ';
  const retry=document.createElement('button');retry.className='hud-button';retry.textContent='Retry';
  retry.onclick=()=>location.reload();panel.append(retry);$('main').append(panel);
}
try{
$('#ribbon').inert=true;$('main').inert=true;
const [response,cover]=await Promise.all([fetch('data/atlas.json'),loadLandCover(project,requestDraw)]);landCover=cover;if(!response.ok)throw Error(`Data request failed (${response.status})`);data=await response.json();
$('#loading').textContent='Mapping towns and boundaries…';
data.farms=[];data.parks=naturalWonders;
await loadLayers(data,project);data.wonders.push(...landmarks);palette();
const initial=new URLSearchParams(location.hash.slice(1));
// Older Economy links used year alone. Keep it independent of map time.
if(initial.get('advisor')==='economy'&&!initial.has('advisorYear')&&!timelineLenses[initial.get('lens')]&&initial.has('year')){
  initial.set('advisorYear',initial.get('year'));
  navigate('#'+initial);
}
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
const ensureRegional=optionalLayer('Regional connections',async()=>{
  const response=await fetch('data/regional-routes.json');
  if(!response.ok)throw Error('Regional routes unavailable');
  artWorld.nearby=prepareTransport(await response.json(),project);
},requestDraw);
artWorld.ensureRegional=ensureRegional;
resize();
$('#loading').classList.add('loading-progress');
$('#loading').textContent='Matching statistics to places…';
await loadEconomicGeography(data);
await Promise.all([
  setupTimeline(data,municipalLenses),loadIndicators(data),
  loadGalleries(data,{openModal,requestDraw,reset,switchLens,update(id){
    if(lens===id){renderLensControls();navigate('#'+mapState());requestDraw();}
  },locate(place){
    const [x,y]=project(place.lon,place.lat);
    cam.s=10;cam.x=W/2-x*cam.s;cam.y=H/2-y*cam.s;
    requestDraw();
  }}),
  initial.get('lens')==='farms'||initial.get('kind')==='farm'?ensureFarms():null,
  initial.get('lens')==='city-detail'||['local-unit','census-settlement'].includes(initial.get('kind'))?ensureLocal():null
]);
if(initial.get('lens')==='city-detail'&&!cityDetail.groups.size)initial.set('lens','terrain');
if(cityAreas.includes(initial.get('area')))localCity=initial.get('area');

setGrowthPeriod(data,Number(initial.get('from')),Number(initial.get('to')));
if(Object.hasOwn(farmCategories,initial.get('resource')))farmCategory=initial.get('resource');
const initialMonth=Number(initial.get('month'));if(initialMonth>=1&&initialMonth<=12&&Number.isInteger(initialMonth))tourMonth=initialMonth;
if(['total','domestic','foreign'].includes(initial.get('group')))tourGroup=initial.get('group');
data.previewElevation=data.cells.flatMap((p,i)=>p.o?[{x:grid.cx(i),y:grid.cy(i),color:'hsl('+(105-75*Math.min(1,p.e/1800))+' 30% '+(73-27*Math.min(1,p.e/1800))+'%)'}]:[]);
data.previewCities=cityAreas;
registerPlaces([...data.centres,...data.profiles,...data.settlements,...cityDetail.settlements,...kosovoCities]);
atlasMenu.enable(data);
initLanguage(()=>{
  if(galleryTitles[lens])renderLensControls();
  requestDraw();
});
if(data.missing?.length){
  const message=document.createElement('div');
  message.className='layer-status';
  message.textContent='Unavailable · '+data.missing.join(', ')+' ';
  const retry=document.createElement('button');retry.className='hud-button';retry.textContent='Retry';
  retry.onclick=()=>location.reload();message.append(retry);$('#layer-messages').append(message);
}
$('#ribbon').inert=false;$('main').inert=false;$('#loading').remove();resize();const params=new URLSearchParams(initial);
const openLensMenu=params.get('menu')==='lenses';
if(params.has('menu')){params.delete('menu');navigate('#'+params);}
const requested=params.get('lens');
setLens(Object.hasOwn(mapNotes,requested)||Object.hasOwn(municipalLenses,requested)?requested:'terrain');
data.galleries[lens]?.restore(params);
if(lens==='city-detail'){
  frameLocal();
  if(localCity==='Novi Sad' && !params.has('place')){
    const mode=params.get('grid');
    if(mode==='1km'||mode==='estimate')showPopulationLayer(mode==='1km'?'census':'estimate');
  }
}
if(params.has('place')){
  const name=normalize(params.get('place'));
  const place=[...searchablePlaces(),...data.settlements].find(p=>{
    if(params.has('id')&&String(p.id)!==params.get('id'))return false;
    if(params.has('kind')&&p.kind!==params.get('kind'))return false;
    return normalize(p.name)===name||(p.kind==='farm'&&normalize(p.municipality)===name);
  });
  if(place)selectPlace(municipalLenses[lens]&&place.region||place);
}
if(params.get('advisor')==='explorer')openGrowthExplorer();
else if(params.get('advisor')==='economy')showEconomy();
else if(openLensMenu)atlasMenu.openCatalogue();
window.addEventListener('resize',resize);
  if(municipalLenses[lens]&&Object.hasOwn(municipalLenses,params.get('compare'))&&params.get('compare')!==lens){
    other=params.get('compare');
    if(other==='tourism')ensureTourism();
    $('#divider').value=params.get('split')??50;
    $('#divider').oninput({target:$('#divider')});updateComparison();
  }
  if(other&&selectedRegion){showRegion(selectedRegion);if(W>700)atlasMenu.showKey();}
  if(cityFocus){
    [...document.querySelectorAll('[data-city-section]')].find(b=>b.dataset.citySection===params.get('tab'))?.click();
    const district=params.get('district');
    if(cityFocus.model.districts.some(d=>d.code===district))selectPlace({kind:'district',code:district},false);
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
}catch(e){retryAtlas('The atlas could not load.');console.error(e);}
