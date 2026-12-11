import {esc} from './usaciv/format.js';

export const farmCategories = {
  wheat: {label:'Wheat & spelt', unit:'ha', book:'cereals', color:'#edc069'},
  maize: {label:'Grain maize', unit:'ha', book:'cereals', color:'#f5ca63'},
  vineyards: {label:'Vineyards', unit:'ha', book:'orchards', color:'#b99bc5'},
  raspberries: {label:'Raspberries', unit:'ha', book:'fruit', color:'#ed8a91'},
  apples: {label:'Apples', unit:'ha', book:'fruit', color:'#ed936d'},
  plums: {label:'Plums', unit:'ha', book:'fruit', color:'#c7abd9'},
  cattle: {label:'Cattle', unit:'head', book:'livestock', color:'#e6ba8c'},
  sheep: {label:'Sheep', unit:'head', book:'livestock', color:'#f1e8ce'},
  hives: {label:'Beehives', unit:'hives', book:'hives', color:'#f0b257'},
};

const censusUrl = 'https://popispoljoprivrede.stat.gov.rs/en-US/tabele/';
const ariljeUrl = 'https://www.zis.gov.rs/en/vesti/2024-season-of-raspberries/';
const number = new Intl.NumberFormat('en-GB', {maximumFractionDigits:2});
const percentage = new Intl.NumberFormat('en-GB', {maximumFractionDigits:2});

export async function loadFarmResources(atlas) {
  const response = await fetch('data/farm-resources.json');
  if (!response.ok) throw Error('Agriculture census unavailable');
  const dataset = await response.json();
  const seats = new Map(atlas.centres.map(c=>[c.name,c]));
  return dataset.areas.map(area=>{
    const seat = seats.get(area.municipality);
    if (!seat) throw Error('Missing municipal seat for agriculture record '+area.municipality);
    const category = area.signature, resource = farmCategories[category];
    return {...area, id:'farm-'+area.id, regionId:area.id, kind:'farm', year:dataset.year,
      lon:seat.lon, lat:seat.lat, category, label:resource.label, shortLabel:area.municipality,
      tag:'Agricultural resource', name:area.municipality+' · '+resource.label,
      sources:dataset.sources, national:dataset.national, url:dataset.sources[resource.book].url,
      priority:100*area.values[category]/dataset.national[category]};
  }).sort((a,b)=>b.priority-a.priority || a.name.localeCompare(b.name,'sr-Latn'));
}

export function farmDetails(place) {
  const resource = farmCategories[place.category];
  const total = number.format(place.values[place.category])+' '+resource.unit;
  const categoryTable = place.sources[resource.book];
  const heading = '<div class="tag">Agriculture · RZS '+place.year+'</div><h2>'+esc(place.municipality)+'</h2>'+
    '<h3>'+esc(resource.label)+'</h3><div class="value">'+total+'</div>';
  const rule = '<p>'+percentage.format(place.priority)+'% of Serbia’s recorded total. Of the nine resources compared, this is the one for which '+esc(place.municipality)+' accounts for the largest national share.</p>';
  const origin = place.municipality==='Arilje' ?
    '<p><strong>Ariljska malina</strong> is a protected appellation of origin for raspberries grown in the Arilje hills. The census figure covers all raspberry land in the municipality. <a href="'+ariljeUrl+'" target="_blank" rel="noreferrer">Serbian Intellectual Property Office</a></p>' : '';
  const rows = Object.entries(farmCategories).map(([key,item])=>{
    const n = place.values[key];
    return '<tr><th scope="row">'+esc(item.label)+'</th><td>'+(n==null?'No data':number.format(n)+' '+item.unit)+'</td></tr>';
  }).join('');
  return heading+rule+origin+'<details><summary>All nine resources in '+esc(place.municipality)+'</summary>'+
    '<table><tbody>'+rows+'</tbody></table><small>Crop values measure area in hectares. Livestock and beehives were counted on 30 September 2023.</small></details>'+
    '<small>The emblem marks the municipal seat. Each figure covers the entire administrative area.</small>'+
    '<p><a href="'+esc(categoryTable.url)+'" target="_blank" rel="noreferrer">RZS Table '+esc(categoryTable.table)+' · workbook</a> · <a href="'+censusUrl+'" target="_blank" rel="noreferrer">Census tables</a></p>';
}

// Small painted resource medallions share a bronze rim and silhouette size
// with the atlas banners. All paths below use the same twelve-unit radius.
function ellipse(ctx,x,y,rx,ry,angle,fill) {
  ctx.fillStyle=fill;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,angle,0,2*Math.PI);
  ctx.fill();
}

function leaf(ctx,x,y,angle) {
  ellipse(ctx,x,y,3,1.35,angle,'#9ab06a');
}

function grain(ctx,maize) {
  ctx.strokeStyle='#e5bb64';
  ctx.lineWidth=1.1;
  ctx.beginPath();ctx.moveTo(-2,7);ctx.quadraticCurveTo(0,2,2,-6);ctx.stroke();
  if (maize) {
    ellipse(ctx,0,-1,3.8,6,.18,'#e8ac45');
    for(let y=-4;y<=3;y+=2.5)for(const x of [-1.1,1.3])
      ellipse(ctx,x+.22*y*-1,y,.85,1.0,0,'#ffe395');
    ellipse(ctx,-3,3,1.6,5,-.65,'#85a066');
    ellipse(ctx,2.8,3,1.5,4.9,.65,'#aec177');
  } else {
    for(let y=3;y>=-4;y-=3) {
      const x=-y*.25;
      ellipse(ctx,x-1.8,y,1.25,2.7,-.7,'#edbc5e');
      ellipse(ctx,x+1.8,y-1,1.25,2.6,.78,'#ffe3a0');
    }
  }
}

function fruit(ctx,category) {
  const apples=category==='apples', plums=category==='plums';
  ctx.strokeStyle='#8c673b';ctx.lineWidth=1.3;
  ctx.beginPath();ctx.moveTo(0,-3);ctx.quadraticCurveTo(0,-5,2,-7);ctx.stroke();
  leaf(ctx,-2,-5,.42);
  if (apples || plums) {
    if(apples) {
      ellipse(ctx,-1.8,1,3.8,4.9,-.28,'#e27c55');
      ellipse(ctx,1.6,1,3.8,4.9,.28,'#e78b5d');
    } else {
      ellipse(ctx,0,1.4,4.7,5.7,.24,'#ae81ae');
    }
    ellipse(ctx,-2,-.4,1.1,2.1,.38,apples?'#ffd19b':'#e5c1e6');
    return;
  }
  const grape=category==='vineyards';
  const positions=grape?[[-3,-2],[2,-2],[-1,1.4],[3,1.6],[.5,4.8]]:
    [[-3,-2],[0,-3],[3,-2],[-4,.5],[-1,0],[2,.6],[-2.7,3],[.7,3.5],[-.4,5.9]];
  for(const [x,y] of positions){
    const r=grape?2.55:1.95;
    ellipse(ctx,x,y,r,r,0,grape?'#c9a2cd':'#e98890');
    ellipse(ctx,x-.6,y-.7,.7,.65,0,grape?'#f4def5':'#ffd0b2');
  }
}

function livestock(ctx,isSheep) {
  if (isSheep) {
    for(const [x,y] of [[-3,0],[-.6,-2],[2,-1],[1,2],[-2,1.6]]) {
      ellipse(ctx,x,y,3.2,3,0,'#eee6ca');
    }
    ellipse(ctx,4.1,.1,2.3,2.7,-.32,'#b48e70');
    ellipse(ctx,5.8,-1,1.5,.85,-.3,'#c5a187');
    ctx.fillStyle='#d6bc9b';ctx.fillRect(-3,3,1.5,2.9);ctx.fillRect(1.6,3,1.5,2.9);
  } else {
    ctx.strokeStyle='#f1dfac';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(-2.3,-2);ctx.quadraticCurveTo(-6,-2,-6,-5.6);
    ctx.moveTo(2.3,-2);ctx.quadraticCurveTo(6,-2,6,-5.6);ctx.stroke();
    ellipse(ctx,-4,-.8,2.6,1.4,.36,'#e4b086');
    ellipse(ctx,4,-.8,2.6,1.4,-.36,'#e4b086');
    ellipse(ctx,0,.6,3.8,5.4,0,'#ca9365');
    ellipse(ctx,0,4.1,3,1.7,0,'#f4d2ac');
    ellipse(ctx,-1.6,.1,.55,.65,0,'#514536');
    ellipse(ctx,1.6,.1,.55,.65,0,'#514536');
  }
}

function beehive(ctx) {
  ellipse(ctx,0,.1,5.5,5.8,0,'#e2a647');
  ctx.fillStyle='#e9b358';ctx.fillRect(-5.6,1.5,11.2,3.5);
  ctx.fillStyle='#ffe1a0';ctx.fillRect(-6.6,4.4,13.2,1.6);
  ctx.strokeStyle='#986630';ctx.lineWidth=1;
  for(const y of [-2,.5,3]){
    const x=y===-2?4.5:5.3;
    ctx.beginPath();ctx.moveTo(-x,y);ctx.quadraticCurveTo(0,y+1.8,x,y);ctx.stroke();
  }
  ellipse(ctx,.4,3.1,1.4,1.5,0,'#513d30');
}

export function drawFarmMarker(ctx,place,x,y,size) {
  ctx.save();ctx.translate(x,y);ctx.scale(size/12,size/12);
  ctx.beginPath();ctx.arc(0,0,11,0,2*Math.PI);ctx.fillStyle='#514733';ctx.fill();
  ctx.strokeStyle='#f4deb0';ctx.lineWidth=1.55;ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,8.9,0,2*Math.PI);ctx.strokeStyle='#9e8251';ctx.lineWidth=.55;ctx.stroke();
  switch(place.category){
    case 'wheat': case 'maize': grain(ctx,place.category==='maize');break;
    case 'cattle': case 'sheep': livestock(ctx,place.category==='sheep');break;
    case 'hives': beehive(ctx);break;
    default: fruit(ctx,place.category);
  }
  ctx.restore();
}
