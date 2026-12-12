import {placeName,translate} from './language.js';
import {drawPlaque, captionFont} from './usaciv/ext/cityView/plaque.js';

// Opposite neighbours first, so even a city with only two districts has a balanced plan.
const directions = [5, 2, 0, 3, 4, 1];

export function districtHexes(grid, cells, center, districts, occupied) {
  if (center < 0 || !districts.length) return [];
  const seen = new Set([center]);
  const sites = [];
  let ring = [center];
  while (ring.length && sites.length < districts.length) {
    const next = [];
    for (const cell of ring) {
      for (const direction of directions) {
        const neighbour = grid.neighbour(cell, direction);
        if (neighbour < 0 || seen.has(neighbour)) continue;
        seen.add(neighbour);
        next.push(neighbour);
        if (cells[neighbour].o === 1 && !occupied.has(neighbour)) sites.push(neighbour);
      }
    }
    ring = next;
  }
  return districts.slice(0, sites.length).map((district, i) => ({district, cell: sites[i]}));
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function drawDistricts(ctx, grid, layout, screen, scale, markers, banners, activeDistrict) {
  const hexRadius = grid.R * scale;
  if (hexRadius < 9) return;
  const radius = Math.max(9, Math.min(30, hexRadius * .46));
  const plaques = layout.map(({district, cell}) => {
    const [x, y] = screen(grid.cx(cell), grid.cy(cell));
    return {district, x, y, box: {x: x-radius, y: y-radius, w: 2*radius, h: 2*radius}};
  });
  const obstacles = banners.map(([x,y,w,h]) => ({x,y,w,h}));
  ctx.save();
  ctx.textBaseline = 'middle';
  for (const p of plaques) {
    const d = p.district;
    ctx.font=captionFont;
    const text=translate(d.plaque)+' ×'+d.lq.toFixed(1);
    const w=ctx.measureText(text).width+12, h=16;
    const captionSpots=[
      [p.x,p.y+radius], [p.x,p.y-radius], [p.x+radius+w/2,p.y], [p.x-radius-w/2,p.y]
    ];
    const caption=hexRadius>=36 && captionSpots.map(([cx,cy])=>({x:cx-w/2,y:cy-h/2,w,h,text})).find(box=>
      !obstacles.some(b=>overlaps(box,b)) && !plaques.some(other=>other!==p && overlaps(box,other.box))
    );
    drawPlaque(ctx,d,p.x,p.y,radius,caption,activeDistrict===d.code);
    const place={kind:'district',code:d.code,name:d.title+' · '+d.lq.toFixed(1)+'× the national share'};
    markers.push({...p.box,place});
    if(caption){obstacles.push(caption);markers.push({...caption,place});}
  }
  ctx.restore();
}
