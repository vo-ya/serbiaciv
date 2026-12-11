const key = name => name.toLowerCase().replaceAll('đ','dj').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^(grad|city) /,'').replace(/ (city|municipal.*)$/,'').replace(/[^a-z]/g,'').replace(/^beograd$/,'belgrade');

export async function loadLayers(atlas, project) {
  async function read(file) {
    const response = await fetch('data/' + file);
    if (!response.ok) throw new Error('Could not load ' + file);
    return response.json();
  }
  const [settlements, industry, heritage, municipalities, boundaries, meta] = await Promise.all(
    ['settlements.json','industry.json','heritage.json','municipalities.json','boundaries.geojson','municipalities-meta.json'].map(read)
  );
  const stats = new Map();
  for (const row of municipalities) {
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
    return {...row, name:row?.name || label.replace(/ (City|Municipal.*)$/,''), kind:'municipality', tag:'Municipality',lon,lat,path};
  });
  const profiles = municipalities.map(row => {
    const match = provinces.find(p=>p.id===row.id);
    if (match) return match;
    return {...row,kind:'local-unit',tag:'City municipality'};
  });
  Object.assign(atlas,{plants:industry.filter(p=>p.kind==="plant"),mines:industry.filter(p=>p.kind==="mine"),settlements,industry,wonders:heritage,provinces,profiles,nationalJobs:meta.national});
}

export function drawProvinces(ctx, provinces, scale) {
  for (const p of provinces) {
    const n = p.employment;
    ctx.fillStyle = n == null ? '#c2c2afbb' : n < 5000 ? '#d9e4aee8' : n < 15000 ? '#a9c487e8' : n < 50000 ? '#70985ee8' : '#356d50ee';
    ctx.fill(p.path,'evenodd');
    ctx.strokeStyle = '#3e564b';
    ctx.lineWidth = .9 / scale;
    ctx.stroke(p.path);
  }
}

export function provinceForName(provinces,name) {
  return provinces.find(p=>key(p.name)===key(name));
}
