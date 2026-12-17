'use strict';

const experience = document.querySelector('.experience');
const opener = document.querySelector('.open-envelope');
const card = document.querySelector('.card');
const lift = document.querySelector('.card-lift');
const front = document.querySelector('.card-front');
const back = document.querySelector('.card-back');
const status = document.querySelector('.status');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let state = 'closed';
let openingTimer;
let flipped = false;

// Decode both original files before revealing the card, including its hidden face.
const artworkReady = Promise.all([...card.querySelectorAll('img')].map(async (img) => {
  if (!img.complete) {
    await new Promise((resolve, reject) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', reject, { once: true });
    });
  }
  if (!img.naturalWidth) throw new Error('Artwork could not load');
  if (img.decode) await img.decode();
})).then(() => true).catch(() => false);

function finishOpening() {
  if (state !== 'opening') return;
  clearTimeout(openingTimer);
  state = experience.dataset.state = 'open';
  opener.hidden = true;
  card.disabled = false;
  card.removeAttribute('aria-hidden');
  status.textContent = 'Card opened. Front showing. Press Enter or Space on the card to flip it.';
  card.focus({ preventScroll: true });
}

opener.addEventListener('click', async () => {
  if (state !== 'closed') return;
  state = 'loading';
  opener.disabled = true;
  document.querySelector('.invitation p').textContent = 'Unwrapping your card…';
  experience.setAttribute('aria-busy', 'true');
  status.textContent = 'Opening your card…';
  if (!await artworkReady) {
    state = 'closed';
    opener.disabled = false;
    experience.removeAttribute('aria-busy');
    status.textContent = 'The artwork could not load. Please refresh the page to try again.';
    document.querySelector('.invitation p').textContent = 'Please refresh to load your card.';
    return;
  }
  experience.removeAttribute('aria-busy');
  state = experience.dataset.state = 'opening';
  // Remove the invisible envelope hit target so it cannot cover the opened card.
  opener.hidden = true;
  if (motion.matches) finishOpening();
  else openingTimer = setTimeout(finishOpening, 2750);
});

lift.addEventListener('animationend', (event) => {
  if (event.animationName === 'take-out') finishOpening();
});

card.addEventListener('click', () => {
  if (state !== 'open') return;
  flipped = !flipped;
  card.classList.toggle('is-flipped', flipped);
  experience.classList.add('has-flipped');
  front.setAttribute('aria-hidden', String(flipped));
  back.setAttribute('aria-hidden', String(!flipped));
  card.setAttribute('aria-label', `Show the ${flipped ? 'front' : 'back'} of the Christmas card`);
  status.textContent = `${flipped ? 'Back' : 'Front'} of the card showing.`;
});

const snow = document.querySelector('.snow');
function updateMotion() {
  snow.replaceChildren();
  if (motion.matches) {
    if (state === 'opening') finishOpening();
    return;
  }
  const flakes = document.createDocumentFragment();
  for (let i = 0; i < 24; i++) {
    const flake = document.createElement('i');
    flake.className = 'snowflake';
    flake.style.cssText = `left:${Math.random() * 100}%;--size:${1 + Math.random() * 2}px;--duration:${15 + Math.random() * 15}s;--delay:${-Math.random() * 30}s;--opacity:${.12 + Math.random() * .23}`;
    flakes.append(flake);
  }
  snow.append(flakes);
}
motion.addEventListener('change', updateMotion);
updateMotion();
document.addEventListener('visibilitychange', () => {
  snow.querySelectorAll('.snowflake').forEach((flake) => {
    flake.style.animationPlayState = document.hidden ? 'paused' : 'running';
  });
});
