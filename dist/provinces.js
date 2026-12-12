import {prepareMetrics, metricColor} from './municipal-lenses.js?v=3f6f2e278e';
const key = name => name.toLowerCase().replaceAll('đ','dj').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^(grad|city) /,'').replace(/ (city|municipal.*)$/,'').replace(/[^a-z]/g,'').replace(/^beograd$/,'belgrade');

export async function loadLayers(atlas, project) {
  async function read(file) {
    try{
    const response = await fetch('data/' + file);
    if (!response.ok) throw new Error('Could not load ' + file);
    return await response.json();
    }catch(error){
      const fallback={'industry.json':[],'settlements.json':[],'heritage.json':[],'transport.json':{},'occupations.json':{areas:{}}};
      if(!Object.hasOwn(fallback,file))throw error;
      (atlas.missing??=[]).push(file);
      return fallback[file];
    }
  }
  const [settlements, industry, heritage, municipalities, boundaries, meta, occupations, seats, transport] = await Promise.all(
    ['settlements.json','industry.json','heritage.json','municipalities.json','boundaries.geojson','municipalities-meta.json','occupations.json','municipal-seats.json','transport.json'].map(read)
  );
  const stats = new Map();
  for (const row of municipalities) {
    row.occupations = occupations.areas[row.id];
    const name = key(row.name);
    if (!stats.has(name) || row.employment > stats.get(name).employment) stats.set(name,row);
  }
  const provinces = boundaries.features.map(feature => {
    const label = feature.properties.shapeName;
    const row = stats.get(key(label));
    const geom = feature.geometry;
    const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
    const path = new Path2D();
    for (const polygon of polygons) for (const ring of polygon) {
      ring.forEach(([lon,lat],index) => {
        const xy = project(lon,lat);
        if (index) path.lineTo(...xy); else path.moveTo(...xy);
      });
      path.closePath();
    }
    const ring = polygons[0][0];
    const lon = ring.reduce((s,p)=>s+p[0],0)/ring.length;
    const lat = ring.reduce((s,p)=>s+p[1],0)/ring.length;
    return {...row, name:row?.name || label.replace(/ (City|Municipal.*)$/,''), kind:'municipality', tag:'Municipality',lon,lat,path,metrics:prepareMetrics(row||{},meta.national,geom)};
  });
  const profiles = municipalities.map(row => {
    const match = provinces.find(p=>p.id===row.id);
    if (match) return match;
    return {...row,kind:'local-unit',tag:'City municipality'};
  });
  const regionsById = new Map(provinces.map(p=>[p.id,p]));
  const towns = seats.map(seat => {
    const region = regionsById.get(seat.regionId);
    if (!region) throw new Error('Missing municipal boundary for '+seat.name);
    return {...seat, kind:'town', tag:'Municipal seat', population:region.population,
      url:'https://www.geonames.org/'+seat.id+'/', region};
  });
  const centres = [...(atlas.cities || []), ...towns].sort((a,b)=>b.population-a.population);
  const townIds = new Set(towns.map(p=>p.id));
  const otherSettlements = settlements.filter(s=>!townIds.has(s.id) &&
    !atlas.cities?.some(c=>key(c.name)===key(s.name) && Math.hypot(c.lon-s.lon,c.lat-s.lat)<.1));
  Object.assign(atlas,{transport,centres,towns,otherSettlements,plants:industry.filter(p=>p.kind==="plant"),mines:industry.filter(p=>p.kind==="mine"),settlements,industry,wonders:heritage,provinces,profiles,nationalJobs:meta.national});
}

export function drawProvinces(ctx, provinces, scale, lens, selectedRegion) {
  for (const p of provinces) {
    ctx.fillStyle = metricColor(lens,p.metrics[lens]);
    ctx.fill(p.path,'evenodd');
    ctx.strokeStyle = '#536455';
    ctx.lineWidth = .8 / scale;
    ctx.stroke(p.path);
  }
  if(selectedRegion){
    ctx.strokeStyle='#263e36';ctx.lineWidth=4/scale;ctx.stroke(selectedRegion.path);
    ctx.strokeStyle='#ffe8a4';ctx.lineWidth=2/scale;ctx.stroke(selectedRegion.path);
  }
}

export function provinceForName(provinces,name) {
  return provinces.find(p=>key(p.name)===key(name));
}
