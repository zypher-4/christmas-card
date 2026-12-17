'use strict';

// Traced from the outer paper corners in front.jpg (2160 × 3840).
// The 788 × 1400 reference is an inspection copy, never a viewport coordinate.
// Paint order follows the visible paper overlaps; the star notch is excluded.
const memories = [
  { n: 1, alt: 'Three friends make a playful human Christmas tree beside a window.', points: [[307,301],[409,292],[420,307],[419,291],[469,286],[486,509],[325,523]], label: [395,380] },
  { n: 2, alt: 'Six friends in Christmas sweaters form a tree with their arms.', points: [[259,446],[425,473],[390,696],[226,669]], label: [315,561] },
  { n: 3, alt: 'Six friends form a Christmas tree, with raised arms meeting at the top.', points: [[389,478],[552,454],[589,675],[423,701]], label: [487,555] },
  { n: 4, alt: 'Six friends smile with their chins in their hands in two stacks of three.', points: [[122,660],[284,648],[303,878],[138,891]], label: [205,759] },
  { n: 5, alt: 'Friends hold a reclining friend while two fingertips reach toward each other.', points: [[303,646],[479,647],[480,881],[302,881]], label: [389,780] },
  { n: 6, alt: 'Eight friends pose in two stacks with their hands framing their faces.', points: [[484,661],[652,648],[670,882],[500,895]], label: [577,765] },
  { n: 7, alt: 'The whole group poses together in colorful Christmas sweaters.', points: [[48,889],[211,882],[219,1114],[55,1118]], label: [134,1001] },
  { n: 8, alt: 'The group laughs together, leaning and waving for a playful Christmas photograph.', points: [[222,859],[390,875],[359,1107],[194,1083]], label: [291,998] },
  { n: 9, alt: 'Friends give thumbs up, lean together and wave in a festive group portrait.', points: [[374,885],[540,862],[570,1101],[399,1123]], label: [473,1003] },
  { n: 10, alt: 'The group gathers closely for another smiling Christmas portrait.', points: [[575,879],[739,891],[724,1118],[559,1106]], label: [646,1001] }
];
const photoURL = index => `./photos/optimized/${index + 1}.jpg`;
const hotspotSVG = document.querySelector('.photo-hotspots');
const viewer = document.querySelector('.photo-viewer');
const stage = document.querySelector('.photo-stage');
const viewerImage = document.querySelector('.viewer-image');
const loading = document.querySelector('.photo-loading');
const photoError = document.querySelector('.photo-error');
const counter = document.querySelector('.photo-counter');
const closePhoto = document.querySelector('.viewer-close');
const zoomReset = document.querySelector('.zoom-reset');
let photoIndex = 0;
let galleryClosing = false;
let imageReady = false;
let requestID = 0;
let loadingTimer;
let activeLoader;
let neighbors = [];
let zoom = 1, panX = 0, panY = 0, baseWidth = 0, baseHeight = 0;
let lastTap = null;
let gesture = null;
let hadMultiplePointers = false;
const pointers = new Map();
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const artworkPoint = ([x, y]) => [x * 2160 / 788, y * 3840 / 1400];

if (new URLSearchParams(location.search).get('debug') === '1') document.documentElement.classList.add('debug-hotspots');
const paintOrder = [1, 5, 9, 8, 2, 3, 4, 6, 7, 10];
const definitions = document.createElementNS(ns, 'defs');
for (const memory of memories) {
  const cutout = document.createElementNS(ns, 'clipPath');
  cutout.id = `outside-photo-${memory.n}`;
  cutout.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', `M0 0H2160V3840H0Z M${memory.points.map(p => artworkPoint(p).join(' ')).join('L')}Z`);
  path.setAttribute('clip-rule', 'evenodd');
  cutout.append(path); definitions.append(cutout);
}
hotspotSVG.append(definitions);
// Disjoint visible regions give both accurate overlap hits and a natural 1–10
// keyboard order. Nested outside-clips subtract every paper layer above this one.
for (const number of memories.map(memory => memory.n)) {

  const memory = memories[number - 1];
  const link = document.createElementNS(ns, 'a');
  link.setAttribute('href', photoURL(number - 1));
  link.setAttribute('role', 'button');
  link.setAttribute('aria-label', `Open photograph ${number} of 10. ${memory.alt}`);
  link.setAttribute('data-photo', number);
  link.setAttribute('tabindex', '-1');
  const polygon = document.createElementNS(ns, 'polygon');
  polygon.setAttribute('points', memory.points.map(p => artworkPoint(p).join(',')).join(' '));
  let parent = link;
  for (const above of paintOrder.slice(paintOrder.indexOf(number) + 1)) {
    const group = document.createElementNS(ns, 'g');
    group.setAttribute('clip-path', `url(#outside-photo-${above})`);
    parent.append(group); parent = group;
  }
  parent.append(polygon);
  link.addEventListener('click', event => {
    event.preventDefault(); event.stopPropagation();
    if (hotspotsEnabled()) openPhoto(number - 1);
  });
  link.addEventListener('keydown', event => {
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); if (hotspotsEnabled()) openPhoto(number - 1); }
  });
  hotspotSVG.append(link);
}
// Number labels are a separate, non-interactive layer so none are obscured.
for (const memory of memories) {
  const label = document.createElementNS(ns, 'text');
  const [x, y] = artworkPoint(memory.label);
  label.setAttribute('x', x); label.setAttribute('y', y);
  label.setAttribute('class', 'hotspot-number'); label.setAttribute('aria-hidden', 'true');
  label.textContent = memory.n; hotspotSVG.append(label);
}
function hotspotsEnabled() { return state === 'open' && !flipped && !flipping && !viewer.open && !galleryClosing; }
function syncHotspots() {
  const enabled = hotspotsEnabled();
  hotspotSVG.classList.toggle('is-active', enabled);
  hotspotSVG.setAttribute('aria-hidden', String(!enabled));
  hotspotSVG.querySelectorAll('a').forEach(link => link.setAttribute('tabindex', enabled ? '0' : '-1'));
  front.inert = !enabled;
}
syncHotspots();

function resetView() {
  zoom = 1; panX = panY = 0;
  pointers.clear(); gesture = null; hadMultiplePointers = false; lastTap = null;
  renderView();
}
function renderView() {
  const maxX = Math.max(0, (baseWidth * zoom - stage.clientWidth) / 2);
  const maxY = Math.max(0, (baseHeight * zoom - stage.clientHeight) / 2);
  panX = clamp(panX, -maxX, maxX); panY = clamp(panY, -maxY, maxY);
  viewerImage.style.transform = `translate(-50%, -50%) translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`;
  zoomReset.textContent = `${Math.round(zoom * 100)}%`;
  stage.classList.toggle('is-zoomed', zoom > 1.01);
  document.querySelector('.zoom-out').disabled = !imageReady || zoom <= 1;
  document.querySelector('.zoom-in').disabled = !imageReady || zoom >= 4;
  zoomReset.disabled = !imageReady;
}
function fitPhoto() {
  if (!viewer.open || !imageReady) return;
  const fit = Math.min(stage.clientWidth / viewerImage.naturalWidth, stage.clientHeight / viewerImage.naturalHeight);
  baseWidth = viewerImage.naturalWidth * fit; baseHeight = viewerImage.naturalHeight * fit;
  viewerImage.style.width = `${baseWidth}px`; viewerImage.style.height = `${baseHeight}px`;
  resetView();
}
function zoomAt(next, x = 0, y = 0) {
  if (!imageReady) return;
  next = clamp(next, 1, 4);
  const ratio = next / zoom;
  panX = x - (x - panX) * ratio; panY = y - (y - panY) * ratio;
  zoom = next; renderView();
}
function preloadNeighbors() {
  // At most two adjacent downloads; never preload the album on page load.
  neighbors = [-1, 1].map(offset => {
    const image = new Image(); image.decoding = 'async'; image.fetchPriority = 'low';
    image.src = photoURL((photoIndex + offset + 10) % 10); return image;
  });
}
function showPhoto(index, retry = false) {
  photoIndex = (index + 10) % 10;
  const ticket = ++requestID;
  clearTimeout(loadingTimer);
  if (activeLoader) { activeLoader.onload = activeLoader.onerror = null; activeLoader.src = ''; }
  imageReady = false; resetView();
  viewerImage.hidden = true; viewerImage.classList.remove('photo-ready');
  photoError.hidden = true; loading.hidden = true;
  stage.setAttribute('aria-busy', 'true');
  counter.textContent = `${photoIndex + 1} / 10`;
  viewerImage.alt = memories[photoIndex].alt;
  loadingTimer = setTimeout(() => { if (ticket === requestID) loading.hidden = false; }, 180);
  const source = photoURL(photoIndex) + (retry ? `?retry=${Date.now()}` : '');
  const loader = activeLoader = new Image(); loader.decoding = 'async';
  const failed = () => {
    if (ticket !== requestID || !viewer.open) return;
    clearTimeout(loadingTimer); loading.hidden = true; photoError.hidden = false;
    stage.removeAttribute('aria-busy');
  };
  loader.onerror = failed;
  loader.onload = async () => {
    if (ticket !== requestID || !viewer.open) return;
    viewerImage.src = source;
    try { if (viewerImage.decode) await viewerImage.decode(); } catch { failed(); return; }
    if (ticket !== requestID || !viewer.open) return;
    clearTimeout(loadingTimer); loading.hidden = true; imageReady = true;
    viewerImage.hidden = false; fitPhoto(); viewerImage.classList.add('photo-ready');
    stage.removeAttribute('aria-busy'); preloadNeighbors();
  };
  loader.src = source;
}
function openPhoto(index) {
  if (!hotspotsEnabled()) return;
  document.querySelector('#viewer-help').textContent = window.matchMedia('(pointer: fine)').matches ? 'Arrow keys to explore · Use + and − to zoom' : 'Swipe to explore · Pinch or double tap to zoom';
  viewer.showModal();
  document.body.classList.add('gallery-open');
  syncHotspots(); showPhoto(index);
  closePhoto.focus({ preventScroll: true });
}
function closeViewer() {
  if (!viewer.open) return;
  galleryClosing = true;
  ++requestID; clearTimeout(loadingTimer);
  if (activeLoader) { activeLoader.onload = activeLoader.onerror = null; activeLoader.src = ''; }
  viewer.close();
}
viewer.addEventListener('close', () => {
  galleryClosing = false;
  document.body.classList.remove('gallery-open');
  viewerImage.hidden = true; viewerImage.removeAttribute('src');
  imageReady = false; resetView(); syncHotspots();
  document.querySelector(`[data-photo="${photoIndex + 1}"]`).focus({ preventScroll: true });
});
viewer.addEventListener('cancel', event => { event.preventDefault(); closeViewer(); });
closePhoto.addEventListener('click', closeViewer);
document.querySelector('.photo-prev').addEventListener('click', () => showPhoto(photoIndex - 1));
document.querySelector('.photo-next').addEventListener('click', () => showPhoto(photoIndex + 1));
document.querySelector('.photo-retry').addEventListener('click', () => showPhoto(photoIndex, true));
document.querySelector('.zoom-in').addEventListener('click', () => zoomAt(zoom * 1.5));
document.querySelector('.zoom-out').addEventListener('click', () => zoomAt(zoom / 1.5));
zoomReset.addEventListener('click', resetView);
viewer.addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); closeViewer(); }
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); showPhoto(photoIndex + (event.key === 'ArrowLeft' ? -1 : 1)); }
  else if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomAt(zoom * 1.5); }
  else if (event.key === '-') { event.preventDefault(); zoomAt(zoom / 1.5); }
  else if (event.key === '0') { event.preventDefault(); resetView(); }
  else if (event.key === 'Tab') {
    const focusable = [...viewer.querySelectorAll('button')].filter(button => !button.disabled && button.getClientRects().length);
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

// Pointer Events handle touch, pen and mouse with a single gesture state.
// A multi-pointer gesture cannot turn into a swipe after one finger lifts.
const relativePoint = point => { const rect = stage.getBoundingClientRect(); return { x: point.x - rect.left - rect.width / 2, y: point.y - rect.top - rect.height / 2 }; };
function startPinch() {
  const [a, b] = [...pointers.values()];
  const center = relativePoint({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  gesture = { mode: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y), center, scale: zoom, x: panX, y: panY };
  hadMultiplePointers = true; lastTap = null;
}
stage.addEventListener('pointerdown', event => {
  if (!imageReady || (event.pointerType === 'mouse' && event.button !== 0) || event.target.closest('button')) return;
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 1) gesture = { mode: 'one', x: event.clientX, y: event.clientY, panX, panY, time: event.timeStamp, maxMove: 0 };
  else startPinch();
});
stage.addEventListener('pointermove', event => {
  if (!pointers.has(event.pointerId) || !gesture) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size >= 2 && gesture.mode === 'pinch') {
    const [a, b] = [...pointers.values()];
    const center = relativePoint({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    zoom = clamp(gesture.scale * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(gesture.distance, 1), 1, 4);
    const ratio = zoom / gesture.scale;
    panX = center.x - (gesture.center.x - gesture.x) * ratio;
    panY = center.y - (gesture.center.y - gesture.y) * ratio;
    renderView();
  } else if (gesture.mode === 'one') {
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    gesture.maxMove = Math.max(gesture.maxMove, Math.hypot(dx, dy));
    if (zoom > 1.01) { panX = gesture.panX + dx; panY = gesture.panY + dy; renderView(); }
  }
});
stage.addEventListener('pointerup', event => {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  if (hadMultiplePointers) {
    if (pointers.size === 1) { const point = [...pointers.values()][0]; gesture = { mode: 'one', x: point.x, y: point.y, panX, panY, time: event.timeStamp, maxMove: 0 }; }
    if (!pointers.size) { hadMultiplePointers = false; gesture = null; }
    return;
  }
  if (!gesture || gesture.mode !== 'one') return;
  const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
  const elapsed = event.timeStamp - gesture.time;
  if (zoom <= 1.01 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && elapsed < 750) {
    showPhoto(photoIndex + (dx < 0 ? 1 : -1));
  } else if (gesture.maxMove < 12 && Math.hypot(dx, dy) < 12 && elapsed < 320) {
    if (lastTap && event.timeStamp - lastTap.time < 320 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 32) {
      const point = relativePoint({ x: event.clientX, y: event.clientY });
      zoomAt(zoom > 1.01 ? 1 : 2.5, point.x, point.y); lastTap = null;
    } else lastTap = { time: event.timeStamp, x: event.clientX, y: event.clientY };
  }
  gesture = null;
});
stage.addEventListener('pointercancel', () => { pointers.clear(); gesture = null; hadMultiplePointers = false; lastTap = null; });
stage.addEventListener('dragstart', event => event.preventDefault());
new ResizeObserver(fitPhoto).observe(stage);
