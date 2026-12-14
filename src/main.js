import { reveal } from './feedback.js';
import { sync } from './exhibit.js';
const food=document.querySelector('#food-match');
document.querySelector('#open-food').addEventListener('click',()=>{food.hidden=false;sync();document.querySelector('#back').focus();});
document.querySelector('#back').addEventListener('click',()=>{food.hidden=true;sync();document.querySelector('#open-food').focus();});

import { FOODS, createFoodMatchState, attemptMatch, resetFoodMatch, isFoodMatchComplete } from './logic/foodMatch.js';

const tray = document.querySelector('#puzzle');
const slots = document.querySelector('#slots');
const feedback = document.querySelector('#feedback');
const facts = document.querySelector('#facts');
const summary = document.querySelector('#summary');
const reset = document.querySelector('#reset');
let state = createFoodMatchState();
let selected = null;
let drag = null;
let ignorePointerClick = false;

// Pixel-aligned halves share one canvas, so a pair recombines exactly.
const art = (id, side) => '/artwork/aligned-food-pieces/' + id + '_' + side + '.png';
function silhouette(id, side) {
  const sides = side ? [side] : ['left', 'right'];
  return '<span aria-hidden="true" class="shape ' + id + (side ? ' ' + side : ' whole') + '">' +
    sides.map(s => '<img src="' + art(id, s) + '" alt="" draggable="false" class="' + s + '">').join('') + '</span>';
}

function half(item, side) {
  const button = document.createElement('button');
  button.className = 'half ' + side;
  button.dataset.id = item.id;
  button.dataset.side = side;
  button.setAttribute('aria-label', item.name + ' ' + side + ' half');
  button.setAttribute('aria-pressed', 'false');
  button.innerHTML = silhouette(item.id, side);
  return button;
}

function setup() {
  tray.replaceChildren();
  slots.replaceChildren();
  facts.replaceChildren();
  summary.hidden = true;
  feedback.removeAttribute('aria-describedby');
  FOODS.forEach((item, index) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.setAttribute('role', 'listitem');
    slot.innerHTML = '<span class="sr-only">Empty join area ' + (index + 1) + '</span>';
    slots.append(slot);
    tray.append(half(item, 'left'), half(FOODS[(index + 1) % FOODS.length], 'right'));
  });
  announce('Find two halves that fit.');
}

function announce(message) {
  feedback.textContent = state.matched.length + '/3 joined · ' + message;
}

function select(button) {
  selected?.setAttribute('aria-pressed', 'false');
  selected = button;
  selected?.setAttribute('aria-pressed', 'true');
  for (const piece of tray.querySelectorAll('button')) {
    piece.classList.toggle('target', !!button && piece.dataset.side !== button.dataset.side);
  }
}

function join(a, b) {
  select(null);
  if (!b || a.dataset.side === b.dataset.side) {
    announce('Try a half on the opposite side.');
    return;
  }
  const id = a.dataset.id;
  state = attemptMatch(state, id, b.dataset.id);
  if (state.matched.includes(id)) {
    const item = FOODS.find(food => food.id === id);
    const slot = slots.querySelector('.slot:not(.joined)');
    slot.innerHTML = silhouette(id) + '<span class="name">' + item.name + '</span>';
    slot.classList.add('joined');
    a.disabled = b.disabled = true;
    const fact = document.createElement('li');
    fact.innerHTML = '<strong>' + item.name + '</strong> · ' + item.fact;
    facts.append(fact);
    summary.hidden = !isFoodMatchComplete(state);
    if (!summary.hidden) feedback.setAttribute('aria-describedby', 'summary');
    (tray.querySelector('button:enabled') || reset).focus({ preventScroll: true });
  }
  announce(state.feedback);
  reveal(feedback);
}

tray.addEventListener('click', event => {
  const button = event.target.closest('button:enabled');
  if (!button || drag || (ignorePointerClick && event.detail)) return;
  activate(button);
});

function activate(button) {
  if (selected && selected !== button) return join(selected, button);
  select(selected ? null : button);
  announce(selected ? 'Choose a half on the opposite side.' : 'Find two halves that fit.');
}

tray.addEventListener('pointerdown', event => {
  const button = event.target.closest('button:enabled');
  if (!button || drag || !event.isPrimary || event.button !== 0) return;
  ignorePointerClick = false;
  button.setPointerCapture(event.pointerId);
  const transform = getComputedStyle(button).transform;
  const offset = new DOMMatrix(transform === 'none' ? undefined : transform);
  // Freeze a returning half at the contact point, even during the tap dead zone.
  if (transform !== 'none') {
    button.style.transition = 'none';
    button.style.transform = transform;
  }
  drag = { button, pointer:event.pointerId, x:event.clientX, y:event.clientY, offset };
});

function targetAt(event) {
  return document.elementFromPoint(event.clientX, event.clientY)?.closest('#puzzle button:enabled');
}

tray.addEventListener('pointermove', event => {
  if (drag?.pointer !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moving && Math.hypot(dx, dy) < 6) return;
  if (!drag.moving) {
    drag.moving = true;
    select(drag.button);
    drag.button.classList.add('moving');
  }
  drag.button.style.transform = 'translate(' + (dx+drag.offset.m41) + 'px,' + (dy+drag.offset.m42) + 'px)';
  drag.over?.classList.remove('over');
  drag.over = targetAt(event);
  drag.over?.classList.add('over');
});

function cancelDrag() {
  if (!drag) return;
  drag.button.style.transition = '';
  drag.button.style.transform = '';
  if (drag.moving) {
    drag.button.classList.remove('moving');
    drag.over?.classList.remove('over');
    select(null);
  }
  drag = null;
}

tray.addEventListener('pointerup', event => {
  if (drag?.pointer !== event.pointerId) return;
  const { button, moving } = drag;
  const target = targetAt(event);
  cancelDrag();
  if (moving) {
    // Pointer capture sends the synthetic click back to the dragged button.
    ignorePointerClick = true;
    join(button, target);
  } else if (event.pointerType === 'touch') {
    // Touch browsers may suppress the click immediately after a drag.
    ignorePointerClick = true;
    activate(button);
  }
});

tray.addEventListener('pointercancel', event => {
  if (drag?.pointer === event.pointerId) cancelDrag();
});

tray.addEventListener('lostpointercapture', event => {
  if (drag?.pointer === event.pointerId) cancelDrag();
});

function clearInteraction() {
  cancelDrag();
  select(null);
  announce(isFoodMatchComplete(state) ? 'All foods assembled.' : 'Find two halves that fit.');
}

document.querySelector('#back').addEventListener('click', clearInteraction);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') clearInteraction();
});
reset.addEventListener('click', () => {
  clearInteraction();
  state = resetFoodMatch();
  setup();
});
setup();
