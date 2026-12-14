import { reveal } from './feedback.js';
import { extension, limit, threshold, returnDistance } from './logic/pull.js';
import { sync } from './exhibit.js';

const view = document.querySelector('#pull');
const opener = document.querySelector('#open-pull');
const fact = view.querySelector('#pull-fact');
const card = view.querySelector('#pull-card');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const explored = new Set();
const tethers = [...view.querySelectorAll('.tether')];
const stops = tethers.map(setup);

function setup(tether) {
  const model = tether.querySelector('.model');
  const cord = document.createElement('i');
  cord.className = 'cord';
  cord.setAttribute('aria-hidden','true');
  tether.prepend(cord);
  const button = tether.querySelector('button');
  const label = tether.querySelector('strong').textContent;
  const badge = tether.querySelector('span');
  button.setAttribute('aria-label', 'Pull ' + label);
  let distance = 0;
  let drag = null;
  let frame;

  function setDistance(value) {
    distance = value;
    model.style.transform = 'translateY('+value+'px)';
    cord.style.transform = 'scaleY('+(1+value/(cord.offsetHeight||72))+')';
    tether.classList.toggle('ready', value >= threshold);
  }

  function animate(duration, value, done) {
    cancelAnimationFrame(frame);
    const start = performance.now();
    function tick(now) {
      const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now-start)/duration));
      setDistance(value(t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else done?.();
    }
    tick(start);
  }

  function release(success, velocity=0) {
    model.classList.remove('held');
    drag = null;
    const peak = distance;
    // Carry a small amount of release velocity into the damped return.
    // The hard travel stop and rest position remain inviolable.
    const duration = 390;
    animate(duration, t => returnDistance(peak,velocity,t,duration));
    if (!success) return;
    explored.add(tether);
    badge.textContent = 'Explored';
    fact.textContent = tether.dataset.fact;
    reveal(fact);
    card.hidden = explored.size !== tethers.length;
    if (!card.hidden) card.dispatchEvent(new Event("collected"));
  }

  model.onpointerdown = event => {
    if (drag || event.button !== 0) return;
    cancelAnimationFrame(frame);
    drag = { id:event.pointerId, y:event.clientY, initial:distance, pulled:false, time:event.timeStamp, velocity:0 };
    model.setPointerCapture(event.pointerId);
    model.classList.add('held');
  };
  function move(event) {
    if (event.pointerId !== drag?.id) return;
    const delta = event.clientY - drag.y;
    const value = extension(drag.initial + delta);
    const dt = event.timeStamp - drag.time;
    if (dt > 0 && (value !== distance || dt > 55)) {
      drag.velocity = dt > 90 ? 0 : (value-distance)/dt;
      drag.time = event.timeStamp;
    }
    setDistance(value);
    if (delta >= threshold) drag.pulled = true;
  }
  model.onpointermove = move;
  model.onpointerup = event => {
    if (event.pointerId !== drag?.id) return;
    move(event);
    release(drag.pulled,drag.velocity);
  };
  model.onlostpointercapture = model.onpointercancel = event => {
    if (event.pointerId === drag?.id) release(false);
  };

  button.onclick = () => {
    if (drag) return;
    const initial = distance;
    animate(340, t => initial + (limit-initial)*(1-Math.cos(Math.PI*t))/2, () => release(true));
  };

  return function stop() {
    cancelAnimationFrame(frame);
    if (drag && model.hasPointerCapture(drag.id)) model.releasePointerCapture(drag.id);
    drag = null;
    model.classList.remove('held');
    setDistance(0);
    if (!explored.has(tether)) badge.textContent = '';
  };
}

view.querySelector('#pull-reset').onclick = () => {
  explored.clear();
  stops.forEach(stop => stop());
  card.hidden = true;
  fact.textContent = '';
};

function navigate(show) {
  if (!show) stops.forEach(stop => stop());
  view.hidden = !show;
  sync();
  (show ? view.querySelector('#pull-back') : opener).focus();
}
opener.onclick = () => navigate(true);
view.querySelector('#pull-back').onclick = () => navigate(false);
