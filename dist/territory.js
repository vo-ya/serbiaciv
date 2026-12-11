// Natural Earth's two polygons have coincident vertices along the disputed line.
// Stroke each outside edge once and draw only their shared line with dashes.
export function territoryEdges(countries) {
  const kosovo = countries.find(c=>c.name==='Kosovo').geometry.coordinates[0];
  const serbia = countries.find(c=>c.name==='Republic of Serbia').geometry.coordinates[0];
  const segmentKey = (a,b) => [a.join(','),b.join(',')].sort().join('|');
  const kosovoEdges = new Set(kosovo.slice(1).map((p,i)=>segmentKey(kosovo[i],p)));
  const shared = new Set(serbia.slice(1).map((p,i)=>segmentKey(serbia[i],p)).filter(k=>kosovoEdges.has(k)));
  const outer=[], disputed=[];
  for (const ring of [serbia,kosovo]) {
    let last, chain;
    for (let i=1; i<ring.length; i++) {
      const a=ring[i-1], b=ring[i];
      const target=shared.has(segmentKey(a,b)) ? (ring===kosovo?disputed:null) : outer;
      if(target && target!==last){chain=[a];target.push(chain);}
      if(target)chain.push(b);
      last=target;
    }
  }
  return {outer,disputed};
}

export function territoryPaths(countries,project) {
  function path(lines) {
    const result=new Path2D();
    for(const line of lines)line.forEach((p,i)=>{
      if(i)result.lineTo(...project(...p));else result.moveTo(...project(...p));
    });
    return result;
  }
  const edges=territoryEdges(countries);
  const kosovo=countries.find(c=>c.name==='Kosovo').geometry.coordinates;
  const points=edges.outer.flat().map(p=>project(...p));
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const bounds={left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
  return {outer:path(edges.outer),disputed:path(edges.disputed),kosovo:path(kosovo),bounds};
}

export function drawTerritory(ctx,paths,s,noStats) {
  ctx.save();
  if(noStats){ctx.fillStyle='#d4d3c5';ctx.fill(paths.kosovo,'evenodd');}
  ctx.lineJoin='round';ctx.lineWidth=1.6/s;ctx.strokeStyle='#5c6751';ctx.stroke(paths.outer);
  ctx.lineWidth=3/s;ctx.strokeStyle='#f9eed5';ctx.stroke(paths.disputed);
  ctx.setLineDash([5/s,3/s]);ctx.lineWidth=1.8/s;ctx.strokeStyle='#745335';ctx.stroke(paths.disputed);
  ctx.restore();
}

export const statusExplanation='Serbia’s constitution identifies Kosovo and Metohija as part of Serbia. Kosovo declared independence in 2008. Its international status is disputed.';
export const statusSources='<a href="https://www.srbija.gov.rs/kosovo-metohija/en/43376">Government of Serbia</a> · <a href="https://www.icj-cij.org/case/141">International Court of Justice</a>';
