import {lodFor, LOD} from './usaciv/render/art/lod.js';

export function mapDetail(radius) {
  const lod = lodFor(radius);
  // The overview keeps every seat pickable. Smaller places and route classes
  // enter at the original renderer's 10, 22 and 44 CSS-pixel hex thresholds.
  return {
    lod, bannerFloor: lod === LOD.FAR ? 45000 : lod === LOD.MID ? 12000 : 0,
    roadRank: {far:0, mid:4, near:7, close:10}[lod],
    railRank: {far:0, mid:0, near:7, close:10}[lod],
    settlementRank: {far:Infinity, mid:10000, near:2000, close:0}[lod],
    resources: lod === LOD.NEAR || lod === LOD.CLOSE,
    localLabels: lod === LOD.CLOSE
  };
}

export function placeCentres(centres, grid, cells, project) {
  const occupied = new Map();
  // Preserve established city hexes first. Adjacent towns sharing an 8 km
  // cell use the closest unoccupied Serbian hex; coordinates stay in the data.
  for (const p of [...centres].sort((a,b)=>Number(b.kind==='city')-Number(a.kind==='city'))) {
    const [x,y] = project(p.lon,p.lat);
    let cell = grid.cellAt(x,y);
    if (cells[cell]?.o !== 1 || occupied.has(cell)) {
      let best = Infinity;
      for (let i=0;i<cells.length;i++) {
        if (cells[i].o !== 1 || occupied.has(i)) continue;
        const distance = (grid.cx(i)-x)**2 + (grid.cy(i)-y)**2;
        if (distance<best) {cell=i;best=distance;}
      }
    }
    p.cell=cell;
    occupied.set(cell,p);
  }
  return occupied;
}

export function prepareTransport(data,project) {
  const paths = [];
  for (const [kind,lines] of Object.entries(data)) {
    const ranks = new Map();
    for (const {rank,points} of lines) {
      if (!ranks.has(rank)) ranks.set(rank,new Path2D());
      const path=ranks.get(rank);
      points.forEach(([lon,lat],i)=>{
        const [x,y]=project(lon,lat);
        if (i) path.lineTo(x,y); else path.moveTo(x,y);
      });
    }
    for (const [rank,path] of ranks) paths.push({kind,rank,path});
  }
  return paths;
}

export function drawTransport(ctx,paths,detail,scale) {
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  for (const {kind,rank,path} of paths) {
    const rail=kind==='rail';
    if (rank>(rail?detail.railRank:detail.roadRank)) continue;
    const width=rail?1.9:rank<=4?3.2:2.2;
    ctx.setLineDash([]);
    ctx.lineWidth=width/scale;ctx.strokeStyle=rail?'#48483e':'#78694f';ctx.stroke(path);
    ctx.lineWidth=(width-1)/scale;ctx.strokeStyle=rail?'#ded7c3':'#f2dfae';
    if (rail) ctx.setLineDash([3/scale,4/scale]);
    ctx.stroke(path);
  }
  ctx.restore();
}
