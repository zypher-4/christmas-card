'use strict';

const experience = document.querySelector('.experience');
const opener = document.querySelector('.open-envelope');
const card = document.querySelector('.card');
const lift = document.querySelector('.card-lift');
const front = document.querySelector('.card-front');
const back = document.querySelector('.card-back');
const status = document.querySelector('.status');
const prompt = document.querySelector('.open-prompt');
const invitation = document.querySelector('.invitation');
const controls = document.querySelector('.viewing-controls');
const replay = document.querySelector('.replay');
const snow = document.querySelector('.snow');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let state = 'closed';
let openingTimer;
let flipped = false;
let flipping = false;
let flipTimer;
const flipControl = document.querySelector('.flip-control');

// Fetch and decode the original artwork once, including the hidden back face.
const artworkReady = Promise.all([...card.querySelectorAll('img')].map(async (img) => {
  if (!img.complete) await new Promise((resolve, reject) => {
    img.addEventListener('load', resolve, { once: true });
    img.addEventListener('error', reject, { once: true });
  });
  if (!img.naturalWidth) throw new Error('Artwork could not load');
  if (img.decode) await img.decode();
})).then(() => true).catch(() => false);

function setState(next) {
  state = experience.dataset.state = next;
}
function finishOpening() {
  if (state !== 'opening') return;
  clearTimeout(openingTimer);
  setState('open');
  card.inert = false;
  card.removeAttribute('aria-hidden');
  controls.hidden = false;
  status.textContent = 'Card opened. Tap a photo to relive the memory, or use Flip card.';
  syncHotspots();
  document.querySelector('.photo-hotspots a').focus({ preventScroll: true });
}
opener.addEventListener('click', async () => {
  if (state !== 'closed') return;
  setState('loading');
  opener.disabled = true;
  prompt.textContent = 'Unwrapping your card…';
  experience.setAttribute('aria-busy', 'true');
  status.textContent = 'Loading your Christmas card.';
  if (!await artworkReady) {
    setState('closed');
    opener.disabled = false;
    experience.removeAttribute('aria-busy');
    prompt.textContent = 'Please refresh to load your card.';
    status.textContent = 'The artwork could not load. Please refresh the page to try again.';
    return;
  }
  experience.removeAttribute('aria-busy');
  invitation.setAttribute('aria-hidden', 'true');
  document.querySelector('.opening-caption').setAttribute('aria-hidden', 'true');
  setState('opening');
  opener.hidden = true;
  if (motion.matches) finishOpening();
  else openingTimer = setTimeout(finishOpening, 3250);
});
lift.addEventListener('animationend', event => {
  if (event.animationName === 'reveal-card') finishOpening();
});
function showSide(isBack) {
  flipped = isBack;
  card.classList.toggle('is-flipped', flipped);
  front.setAttribute('aria-hidden', String(flipped));
  back.setAttribute('aria-hidden', String(!flipped));
  flipControl.setAttribute('aria-label', `Show the ${flipped ? 'front' : 'back'} of the card`);
  document.querySelector('.album-hint').classList.toggle('hint-hidden', flipped);
  syncHotspots();
}
function finishFlip() {
  if (!flipping) return;
  clearTimeout(flipTimer);
  flipping = false;
  flipControl.removeAttribute('aria-disabled');
  syncHotspots();
}
flipControl.addEventListener('click', () => {
  if (state !== 'open' || flipping || document.querySelector('.photo-viewer').open) return;
  flipping = true;
  flipControl.setAttribute('aria-disabled', 'true');
  showSide(!flipped);
  status.textContent = `${flipped ? 'Back' : 'Front'} of the card showing.`;
  if (motion.matches) finishFlip();
  else flipTimer = setTimeout(finishFlip, 1100);
});
document.querySelector('.card-turn').addEventListener('transitionend', event => {
  if (event.propertyName === 'transform') finishFlip();
});
replay.addEventListener('click', () => {
  if (state !== 'open' || flipping || document.querySelector('.photo-viewer').open) return;
  clearTimeout(openingTimer);
  setState('closed');
  card.inert = true;
  card.setAttribute('aria-hidden', 'true');
  // Reset the hidden card without leaving a half-finished flip on the next reveal.
  const turn = document.querySelector('.card-turn');
  turn.style.transition = 'none';
  showSide(false);
  void turn.offsetWidth;
  turn.style.transition = '';
  experience.classList.remove('has-flipped');
  controls.hidden = true;
  syncHotspots();
  invitation.removeAttribute('aria-hidden');
  document.querySelector('.opening-caption').removeAttribute('aria-hidden');
  prompt.textContent = 'A small surprise, waiting inside.';
  opener.hidden = false;
  opener.disabled = false;
  status.textContent = 'The envelope is closed again. Open it whenever you like.';
  opener.focus({ preventScroll: true });
});

// Decorative vectors are generated locally; there are no fonts or remote assets.
let seed = 1225;
function random() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
const ns = 'http://www.w3.org/2000/svg';
function svgPath(d, stroke, width) {
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', d); path.setAttribute('stroke', stroke);
  path.setAttribute('stroke-width', width); path.setAttribute('fill', 'none');
  path.setAttribute('stroke-linecap', 'round'); return path;
}
document.querySelectorAll('.greenery').forEach(svg => {
  let needlesA = '', needlesB = '';
  for (let branch = 0; branch < 6; branch++) {
    const startX = 14 + branch * 12, startY = 10 + branch * 65;
    const endX = startX + 155 - branch * 12, endY = startY + 100;
    svg.append(svgPath(`M${startX} ${startY} Q${endX - 45} ${startY + 16} ${endX} ${endY}`, '#68704c', 1.3));
    for (let n = 0; n < 20; n++) {
      const t = n / 20, x = startX + (endX - startX) * t, y = startY + (endY - startY) * t * t;
      const length = (1 - t) * 28 + 7;
      needlesA += `M${x} ${y}l${length * .5} ${-length} `;
      needlesB += `M${x} ${y}l${-length * .6} ${length * .65} `;
    }
  }
  svg.append(svgPath('M0 0Q50 180 95 450', '#6f6b42', 2));
  svg.append(svgPath(needlesA, '#42604a', 1.5), svgPath(needlesB, '#2e4c3b', 1.7));
});
const wire = document.querySelector('.light-wire');
const wirePath = wire.querySelector('path');
const lightPositions = [];
for (let i = 0; i < 22; i++) {
  const point = wirePath.getPointAtLength(wirePath.getTotalLength() * (i + .5) / 22);
  const light = document.createElement('i');
  light.className = 'light';
  light.style.cssText = `left:${point.x / 1440 * 100}%;--duration:${3 + random() * 4}s;--delay:${-random() * 7}s`;
  document.querySelector('.lights').append(light);
  lightPositions.push({ light, y: point.y / 220 });
}
function positionLights() { lightPositions.forEach(({ light, y }) => { light.style.top = `${y * wire.clientHeight - 5}px`; }); }
positionLights();
new ResizeObserver(positionLights).observe(wire);
for (let i = 0; i < 12; i++) {
  const dot = document.createElement('i');
  dot.style.cssText = `left:${i % 2 ? 87 + random() * 12 : random() * 10}%;top:${10 + random() * 80}%;--size:${12 + random() * 35}px`;
  document.querySelector('.bokeh').append(dot);
}
for (let i = 0; i < 18; i++) {
  const particle = document.createElement('i');
  const angle = (i / 18) * Math.PI * 2;
  particle.style.cssText = `--x:${Math.cos(angle) * (80 + random() * 100)}px;--y:${Math.sin(angle) * (90 + random() * 120) - 50}px`;
  document.querySelector('.gold-dust').append(particle);
}
function updateMotion() {
  snow.replaceChildren();
  if (motion.matches) {
    if (flipping) finishFlip();
    if (state === 'opening') finishOpening();
    return;
  }
  const flakes = document.createDocumentFragment();
  for (let i = 0; i < 32; i++) {
    const near = i % 4 === 0;
    const flake = document.createElement('i');
    flake.className = 'snowflake';
    flake.style.cssText = `left:${random() * 100}%;--size:${near ? 2.5 : 1 + random()}px;--duration:${near ? 13 + random() * 6 : 23 + random() * 14}s;--delay:${-random() * 35}s;--opacity:${near ? .32 : .12 + random() * .1};--drift:${near ? -36 : 22}px`;
    flakes.append(flake);
  }
  snow.append(flakes);
}
motion.addEventListener('change', updateMotion);
updateMotion();
document.addEventListener('visibilitychange', () => document.body.classList.toggle('is-paused', document.hidden));
