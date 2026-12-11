// Use the main map's projected coordinates for the terrain, viewport and all navigation.
export function createOverview(canvas, {atlas, landCover, borders, project, onJump}) {
  const ctx = canvas.getContext('2d');
  const terrain = document.createElement('canvas');
  const bg = terrain.getContext('2d');
  const bounds = borders.bounds;
  const centreX = (bounds.left + bounds.right) / 2;
  const centreY = (bounds.top + bounds.bottom) / 2;
  let width = 0, height = 0, dpr = 0;
  let scale, left, top, lastView, paintedView;

  function addLine(path, points, closed) {
    points.forEach((point, i) => {
      const [x, y] = project(...point);
      if (i) path.lineTo(x, y); else path.moveTo(x, y);
    });
    if (closed) path.closePath();
  }
  function addGeometry(path, geometry) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    for (const polygon of polygons) for (const ring of polygon) addLine(path, ring, true);
  }
  const neighbours = new Path2D(), sea = new Path2D(), rivers = new Path2D();
  for (const country of atlas.countries) {
    if (!['Republic of Serbia', 'Kosovo'].includes(country.name)) addGeometry(neighbours, country.geometry);
  }
  if (atlas.adriatic) addGeometry(sea, atlas.adriatic);
  for (const river of atlas.rivers) {
    if (['Danube', 'Sava', 'Drina', 'Tisa', 'Morava'].includes(river.name)) addLine(rivers, river.points, false);
  }

  function paintTerrain() {
    // Fixed framing at every zoom; preserve kilometres per pixel on both axes.
    scale = Math.min(width / (bounds.right - bounds.left), height / (bounds.bottom - bounds.top)) * 0.89;
    left = centreX - width / (2 * scale);
    top = centreY - height / (2 * scale);
    terrain.width = canvas.width = Math.round(width * dpr);
    terrain.height = canvas.height = Math.round(height * dpr);
    bg.fillStyle = '#c9ceba';
    bg.fillRect(0, 0, terrain.width, terrain.height);
    bg.setTransform(dpr * scale, 0, 0, dpr * scale, -left * dpr * scale, -top * dpr * scale);
    bg.imageSmoothingQuality = 'high';
    landCover.paintContext(bg);
    bg.fillStyle = '#7399a8';
    bg.fill(sea, 'evenodd');
    landCover.paint(bg, {left, top, right: left + width / scale, bottom: top + height / scale, scale}, true);
    bg.lineJoin = 'round';
    bg.strokeStyle = '#737763';
    bg.lineWidth = 0.55 / scale;
    bg.stroke(neighbours);
    bg.strokeStyle = '#538592';
    bg.lineWidth = 0.8 / scale;
    bg.stroke(rivers);
    bg.strokeStyle = '#555b41';
    bg.lineWidth = 1.15 / scale;
    bg.stroke(borders.outer);
    bg.setLineDash([2.4 / scale, 1.8 / scale]);
    bg.lineWidth = 0.85 / scale;
    bg.strokeStyle = '#72583c';
    bg.stroke(borders.disputed);
  }

  function draw(view) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const resized = w !== width || h !== height || ratio !== dpr;
    lastView = view;
    if (!w || !h || !view) return;
    if (resized) {
      width = w; height = h; dpr = ratio;
      paintTerrain();
    } else if (paintedView && ['left', 'right', 'top', 'bottom'].every(key => paintedView[key] === view[key])) {
      return;
    }
    paintedView = view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(terrain, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const x = (view.left - left) * scale, y = (view.top - top) * scale;
    const rw = (view.right - view.left) * scale, rh = (view.bottom - view.top) * scale;
    ctx.fillStyle = '#141b2b57';
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.rect(x, y, rw, rh);
    ctx.fill('evenodd');
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#473416cc';
    ctx.strokeRect(x, y, rw, rh);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#ffe9a9';
    ctx.strokeRect(x, y, rw, rh);
  }

  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'button');
  canvas.setAttribute('aria-label', 'Overview map of Serbia. Click to recenter, use arrow keys to pan, or press Enter to center on Serbia.');
  canvas.addEventListener('click', event => {
    if (!width || !height) return;
    if (!event.detail && !event.clientX && !event.clientY) { onJump(centreX, centreY); return; }
    const rect = canvas.getBoundingClientRect();
    onJump(left + (event.clientX - rect.left) * width / rect.width / scale,
           top + (event.clientY - rect.top) * height / rect.height / scale);
  });
  canvas.addEventListener('keydown', event => {
    if (!lastView || !width || !height) return;
    if (['Home', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      onJump(centreX, centreY);
      return;
    }
    const direction = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = Math.min(width, height) / (8 * scale);
    onJump((lastView.left + lastView.right) / 2 + direction[0] * step,
           (lastView.top + lastView.bottom) / 2 + direction[1] * step);
  });

  const observer = new ResizeObserver(() => { if (lastView) draw(lastView); });
  observer.observe(canvas);
  return {draw};
}
