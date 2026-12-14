import {indicators} from './indicators.js';
import {regions, regionOf, neighbours} from './profile-regions.js';

export const areaName = p => p.name.replace(/^Grad /,'');
const collator = new Intl.Collator('sr-Latn');
export const alphabetical = (a,b) => collator.compare(areaName(a),areaName(b));
export const growth = (first,last) =>
  Number.isFinite(first) && first>0 && Number.isFinite(last) ? (last-first)*100/first : null;
export const percent = n => Number.isFinite(n) ? n.toFixed(1)+'%' : '—';
export const count = n => Number.isFinite(n) ? n.toLocaleString('en-GB') : '—';

function nights(p) {
  const months = p.tourism?.total;
  return months?.length===12 && months.every(Number.isFinite) ? months.reduce((s,v)=>s+v,0) : null;
}

// Keep comparison periods independent of the current map lens and month.
export const measures = {
  net:['Monthly net pay · RSD · 2025', p=>p.annual?.net[3]],
  employed:['Employed residents · 2025', p=>p.annual?.employed[3]],
  population:['Population estimate · 2022', p=>p.population],
  censusChange:['Population change · 2002–2022', p=>growth(p.census?.[0],p.census?.[2]),percent],
  employment:['Local jobs · 2022', p=>p.employment],
  manufacturing:['Manufacturing · share of jobs · 2022', p=>p.metrics.manufacturing,percent],
  agriculture:['Skilled farm, forestry and fishery workers · share · 2022', p=>p.metrics.agriculture,percent],
  professionals:['Professionals · share · 2022', p=>p.metrics.professionals,percent],
  salaryGrowth:['Net pay growth · 2022–2025', p=>growth(p.annual?.net[0],p.annual?.net[3]),percent],
  employmentGrowth:['Employment growth · 2022–2025', p=>growth(p.annual?.employed[0],p.annual?.employed[3]),percent],
  commuters:['Commuting workers · 2022', p=>p.commuting?.workers[0]],
  tourism:['Tourist nights · 2025', nights],
  ...Object.fromEntries(Object.entries(indicators).filter(([,m])=>!m.categorical&&!m.regional).map(([id,m])=>[id,[m.label+' · '+m.year,p=>p.metrics[id],m.format]]))
};

export function ranking(places,key) {
  const [,get,format=count]=measures[key];
  const rows=places.map(place=>({place,value:get(place)})).filter(r=>Number.isFinite(r.value));
  rows.sort((a,b)=>b.value-a.value || alphabetical(a.place,b.place));
  rows.forEach((row,i)=>{
    row.rank=i && row.value===rows[i-1].value ? rows[i-1].rank : i+1;
    row.label=format(row.value);
  });
  return rows;
}

export function trends(p,economy,field) {
  const series=[p.annual?.[field],regions[regionOf[p.id]]?.[field],economy?.national?.[field]];
  if(!series.every(row=>row?.length===4 && row.every(Number.isFinite) && row[0]>0))return null;
  return series.map(values=>({
    values, change: growth(values[0],values[3]), index:values.map(n=>100*n/values[0])
  }));
}

export function related(area,places) {
  const adjacent=new Set(neighbours[area.id]);
  const distance=p=>Math.hypot((p.lon-area.lon)*80,(p.lat-area.lat)*111);
  const borders=places.filter(p=>adjacent.has(p.id)).sort((a,b)=>distance(a)-distance(b));
  // Total absolute distance over all 19 industry shares. Source dashes
  // indicate no applicable observation and contribute no classified jobs.
  const mixDistance=p=>Object.keys(area.sectors).reduce((sum,k)=>sum+
    Math.abs((area.sectors[k]??0)/area.sectorEmployment-(p.sectors[k]??0)/p.sectorEmployment),0);
  const similar=places.filter(p=>p.id!==area.id && p.sectorEmployment>0)
    .map(p=>({p,d:mixDistance(p)})).sort((a,b)=>a.d-b.d || alphabetical(a.p,b.p))
    .slice(0,3).map(row=>row.p);
  return {borders,similar};
}
