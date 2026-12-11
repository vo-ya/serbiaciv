// Keep the world point under the initial midpoint at the current midpoint.
// Wheel, button and pinch zoom all use the same camera and scale limits.
export function zoomCamera(camera, start, anchor, centre, factor) {
  const scale = Math.max(0.5, Math.min(21, start.s * factor));
  const ratio = scale / start.s;
  camera.x = centre.x - (anchor.x - start.x) * ratio;
  camera.y = centre.y - (anchor.y - start.y) * ratio;
  camera.s = scale;
}

export function bindMapPointers(canvas, {getCamera, draw, tap, hover, clearHover}) {
  const contacts = new Map();
  let gesture = null;
  let canTap = false;

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {x: event.clientX - rect.left, y: event.clientY - rect.top};
  }

  function geometry() {
    const [a, b] = contacts.values();
    if (!b) return {...a, distance: 0};
    return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y)};
  }

  function rebase() {
    gesture = contacts.size ? {start: {...getCamera()}, anchor: geometry()} : null;
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || contacts.has(event.pointerId)) return;
    const first = contacts.values().next().value;
    if (first && first.type !== event.pointerType) return;
    // A compatibility mouse event after a touch tap would refocus the canvas
    // after the selected district has taken focus in City View.
    if (event.pointerType === 'touch') event.preventDefault();
    contacts.set(event.pointerId, {...point(event), type: event.pointerType});
    canTap = contacts.size === 1;
    canvas.setPointerCapture(event.pointerId);
    clearHover();
    if (contacts.size <= 2) rebase();
  });

  function move(event) {
    const contact = contacts.get(event.pointerId);
    const position = point(event);
    if (contact.x === position.x && contact.y === position.y) return;
    Object.assign(contact, position);
    const {start, anchor} = gesture;
    const centre = geometry();
    const camera = getCamera();
    if (contacts.size === 1) {
      const dx = centre.x - anchor.x, dy = centre.y - anchor.y;
      const tolerance = contact.type === 'touch' ? 8 : 4;
      if (canTap && Math.hypot(dx, dy) <= tolerance) return;
      canTap = false;
      camera.x = start.x + dx;
      camera.y = start.y + dy;
    } else {
      // Coincident contacts have no usable scale. Pan until they separate.
      const factor = anchor.distance >= 1 ? centre.distance / anchor.distance : 1;
      zoomCamera(camera, start, anchor, centre, factor);
      if (anchor.distance < 1 && centre.distance >= 1) rebase();
    }
    draw();
  }

  canvas.addEventListener('pointermove', event => {
    if (contacts.has(event.pointerId)) move(event);
    else if (!contacts.size && event.pointerType !== 'touch') {
      const {x, y} = point(event);
      hover(x, y);
    }
  });

  function finish(event) {
    if (!contacts.has(event.pointerId)) return;
    const released = event.type === 'pointerup';
    if (released) move(event);
    const selected = released && canTap;
    const position = contacts.get(event.pointerId);
    const [first, second] = contacts.keys();
    contacts.delete(event.pointerId);
    canTap = false;
    // If a finger lifts, start the next pan or pinch from the current view.
    if (event.pointerId === first || event.pointerId === second) rebase();
    if (selected) tap(position.x, position.y);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, finish);
  }
  canvas.addEventListener('pointerleave', clearHover);
  window.addEventListener('blur', () => {
    contacts.clear();
    gesture = null;
    canTap = false;
    clearHover();
  });
}
