import {placeName,translate} from './language.js';
import {esc,int} from './usaciv/format.js';

export const cityAreas=['Belgrade','Niš','Novi Sad','Užice','Požarevac','Vranje'];
export const boundaryCredit='© EuroGeographics for the administrative boundaries';
export const estimateSource='https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE';
export const geoCensus='https://geocensus.stat.gov.rs/?popis=PS22&jezik=3';
const censusBook='https://publikacije.stat.gov.rs/G2023/Pdf/G20234003.pdf#page=110';
const bands=[100000,125000,150000];
const shades=['#e3d5ab','#bdc69c','#85af98','#4a8d88'];
const settlementColor='#68512f';

function extent(points){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}
async function read(file){
  const r=await fetch('data/'+file);
  if(!r.ok)throw new Error('Missing '+file);
  return r.json();
}
export async function loadCityDetail(atlas,project){
  const [boundaries,census]=await Promise.all([read('city-municipalities.geojson'),read('novi-sad-settlements.json')]);
  const byId=new Map(atlas.profiles.map(p=>[p.id,p]));
  const groups=new Map(cityAreas.map(city=>[city,{places:[]}]));
  for(const {properties,geometry} of boundaries.features){
    const p=byId.get(properties.id);
    const localParent=p?.parentCity?.replace(/^Grad /,'');
    if(!p||!groups.has(localParent))throw Error('Unmatched municipal boundary '+properties.id);
    const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
    const path=new Path2D(),points=[];
    for(const polygon of polygons)for(const ring of polygon){
      ring.forEach((coord,i)=>{
        const pt=project(...coord);
        points.push(pt);
        if(i)path.lineTo(...pt);else path.moveTo(...pt);
      });
      path.closePath();
    }
    Object.assign(p,{localParent,localPath:path,extent:extent(points),lon:properties.lon,lat:properties.lat});
    groups.get(localParent).places.push(p);
  }
  const settlements=census.settlements.map(row=>({...row,kind:'census-settlement',localParent:'Novi Sad'}));
  groups.get('Novi Sad').places=settlements;
  for(const group of groups.values()){
    group.places.sort((a,b)=>a.name.localeCompare(b.name,'sr-Latn'));
    const corners=group.places.flatMap(p=>p.extent?[p.extent.slice(0,2),p.extent.slice(2)]:[project(p.lon,p.lat)]);
    group.extent=extent(corners);
  }
  return {groups,settlements};
}
export function fitExtent(bounds,w,h,withCard=false){
  const mobile=w<=700;
  const left=mobile?24:48,right=mobile?24:withCard?315:75;
  const top=mobile?38:38,bottom=mobile?(withCard?h*.53:Math.min(280,h*.44)):(withCard?80:115);
  const [x0,y0,x1,y1]=bounds;
  const width=Math.max(80,w-left-right),height=Math.max(65,h-top-bottom);
  const s=Math.min(21,width/Math.max(1,x1-x0),height/Math.max(1,y1-y0));
  return {s,x:left+width/2-(x0+x1)*s/2,y:top+height/2-(y0+y1)*s/2};
}
export function payColor(pay){
  if(!Number.isFinite(pay))return '#bdc0bb';
  return shades[bands.filter(t=>pay>=t).length];
}
export function cityDetailLegend(city,year){
  if(city==='Novi Sad')return '<span>● Settlement centre · symbol size shows census population</span><small>Locations · <a href="https://www.geonames.org/">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) and Wikidata</small>';
  const labels=['Under 100k','100k–125k','125k–150k','150k+'];
  return '<span>Average net monthly pay · RSD · '+year+'</span>'+labels.map((label,i)=>'<span><i style="background:'+shades[i]+'"></i>'+label+'</span>').join('')+'<small>'+boundaryCredit+'</small>';
}
export function drawCityBoundaries(ctx,places,selected,scale){
  ctx.save();
  for(const p of places){
    if(!p.localPath)continue;
    ctx.fillStyle=payColor(p.annual?.net.at(-1));ctx.globalAlpha=.83;ctx.fill(p.localPath,'evenodd');
    ctx.globalAlpha=1;ctx.strokeStyle='#465d50';ctx.lineWidth=1.15/scale;ctx.stroke(p.localPath);
  }
  if(selected?.localPath){
    ctx.strokeStyle='#3d3628';ctx.lineWidth=5/scale;ctx.stroke(selected.localPath);
    ctx.strokeStyle='#ffe6a1';ctx.lineWidth=2.6/scale;ctx.stroke(selected.localPath);
  }
  ctx.restore();
}
export function drawLocalPlaces(ctx,places,selected,position,w,h,markers){
  const occupied=[];
  ctx.save();ctx.font='600 12px Georgia';ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineJoin='round';
  const ordered=[...places].sort((a,b)=>Number(b===selected)-Number(a===selected)||b.population-a.population);
  for(const p of ordered){
    const [x,y]=position(p);
    if(x<-8||y<-8||x>w+8||y>h+8)continue;
    const point=!p.localPath;
    const radius=point?3+Math.sqrt(p.population/260438)*10:2;
    const label=placeName(p.name).replace(/ \((Niš|Beograd)\)$/,'');
    const ink=point?settlementColor:'#263f39';
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.fillStyle=p===selected?'#f8ce66':ink;ctx.fill();ctx.strokeStyle=point?'#fff4d4':'#e8e8d0';ctx.lineWidth=1.6;ctx.stroke();
    if(point){
      const hit=Math.max(radius,9);
      markers.push({x:x-hit,y:y-hit,w:hit*2,h:hit*2,place:p});
    }
    const width=ctx.measureText(label).width+6;
    const box=[[x+radius+2,y-8],[x-width-radius-2,y-8],[x-width/2,y-radius-19],[x-width/2,y+radius+2]].find(([bx,by])=>
      bx>=1&&bx+width<w-1&&by>=1&&by+16<h-1&&!occupied.some(([ox,oy,ow])=>bx<ox+ow+2&&bx+width+2>ox&&Math.abs(oy-by)<17));
    if(!box)continue;
    const [bx,by]=box;occupied.push([bx,by,width]);
    ctx.strokeStyle='#f7f2df';ctx.lineWidth=3.5;ctx.strokeText(label,bx+3,by+8);
    ctx.fillStyle=ink;ctx.fillText(label,bx+3,by+8);
    if(point)markers.push({x:bx,y:by,w:width,h:16,place:p});
  }
  ctx.restore();
}
export function localCard(p,economy){
  const parent=esc(p.localParent);
  const actions='<p class="local-actions"><button type="button" class="cover-link" id="local-all">All '+(p.localPath?'municipalities':'settlements')+'</button> · <button type="button" class="cover-link" id="local-parent">'+parent+' City View</button></p>';
  if(!p.localPath)return '<div class="tag">'+parent+' · census settlement</div><h2>'+esc(p.name)+'</h2><div class="value">'+int(p.population)+'</div><small>Residents · 2022 Census</small><p>Men <b>'+int(p.male)+'</b> · Women <b>'+int(p.female)+'</b></p><p>RZS publishes salary and registered employment for the City of Novi Sad as a whole.</p><a href="'+censusBook+'" target="_blank" rel="noreferrer">RZS census by settlement</a> · <a href="'+esc(p.locationUrl)+'" target="_blank" rel="noreferrer">Settlement location</a>'+actions;
  const years=economy.years,latest=years.at(-1),series=p.annual;
  const rows=years.map((year,i)=>'<tr><th scope="row">'+year+'</th><td>'+int(series?.net[i])+'</td><td>'+int(series?.employed[i])+'</td></tr>').join('');
  return '<div class="tag">'+parent+' · city municipality</div><h2>'+esc(p.name)+'</h2><div class="value">'+int(series?.net.at(-1))+' RSD</div><small>Average net monthly pay · '+latest+'</small><p><b>'+int(series?.employed.at(-1))+'</b> registered employed residents · '+latest+'</p><p><button type="button" class="cover-link" id="local-compare">Compare with '+parent+' as a whole</button></p><details><summary>Pay and employment, '+years[0]+'–'+latest+'</summary><table><thead><tr><th>Year</th><th>Net pay (RSD)</th><th>Employed residents</th></tr></thead><tbody>'+rows+'</tbody></table><p><a href="'+esc(economy.salarySources[latest])+'" target="_blank" rel="noreferrer">RZS pay</a> · <a href="'+esc(economy.employmentSources[latest])+'" target="_blank" rel="noreferrer">RZS employment</a></p></details>'+actions;
}

const gridScale=[
  [0,'#e4e5d7','0'],[1,'#cbdcb7','1–99'],[100,'#99bd99','100–999'],
  [1000,'#548e85','1,000–4,999'],[5000,'#2c606e','5,000+']
];
export function gridLegend(mode){
  const estimated=mode==='estimate';
  const title=estimated?'Estimated residents per 1 km² · 2020':'Residents per 1 km² · 2022 census';
  const labels=estimated?['0','>0–<100','100–<1,000','1,000–<5,000','5,000+']:gridScale.map(b=>b[2]);
  const credit=estimated?'<small><a href="'+estimateSource+'" target="_blank" rel="noreferrer">European Commission JRC · GHS-POP R2023A</a></small>':'';
  return '<span>'+title+'</span>'+gridScale.map(([,color],i)=>'<span><i style="background:'+color+'"></i>'+labels[i]+'</span>').join('')+(estimated?'':'<span><i style="background:#beada6"></i>Confidential</span>')+'<span><i style="background:#ccc9bf"></i>No data</span>'+credit;
}
export function prepareGrid(cells,project){
  return cells.map(cell=>{
    const path=new Path2D();
    for(const ring of cell.rings){
      ring.forEach((pt,i)=>{const xy=project(...pt);if(i)path.lineTo(...xy);else path.moveTo(...xy);});
      path.closePath();
    }
    let color=cell.status==='confidential'?'#beada6':'#ccc9bf';
    if(cell.status==='published'||cell.status==='estimated'){
      const band=cell.population>0&&cell.population<1?1:cell.population;
      color=gridScale.findLast(([min])=>band>=min)[1];
    }
    return {id:cell.id,status:cell.status,population:cell.population,path,color};
  });
}
export function drawGridCells(ctx,cells,scale,focus){
  ctx.save();ctx.lineWidth=.6/scale;ctx.strokeStyle='#566653';
  for(const cell of cells){
    ctx.globalAlpha=.85;ctx.fillStyle=cell.color;ctx.fill(cell.path,'evenodd');ctx.globalAlpha=1;ctx.stroke(cell.path);
  }
  if(focus){ctx.lineWidth=2/scale;ctx.strokeStyle='#ffe08a';ctx.stroke(focus.path);}
  ctx.restore();
}
export function gridReading(cell){
  if(cell.status==='estimated'){
    if(cell.population===0)return '0 estimated residents';
    if(cell.population<1)return 'Under 1 estimated resident';
    return 'About '+int(cell.population)+(Math.round(cell.population)===1?' resident':' residents');
  }
  if(cell.status==='published')return int(cell.population)+' residents';
  return cell.status==='confidential'?'Count withheld by RZS':'No data';
}
