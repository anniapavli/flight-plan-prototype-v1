// Exhibition shell: one flattened artwork stays mounted; stations open as
// foreground close-ups over a blurred, darkened copy of the same scene.
import { birds } from './logic/arch.js';

const $ = selector => document.querySelector(selector);
const scene = $('#scene');
const header = $('.scene-header');
const closeups = () => [...document.querySelectorAll('.closeup')];

// Call after any close-up is shown or hidden, before moving focus.
export function sync() {
  const open = closeups().find(section => !section.hidden);
  scene.classList.toggle('dimmed', !!open);
  scene.inert = header.inert = !!open;
  document.documentElement.classList.toggle('overlay-open', !!open);
  if (open) open.scrollTop = 0;
}

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  const open = closeups().find(section => !section.hidden);
  if (!open) return;
  event.preventDefault();
  open.querySelector('nav .close-btn').click();
});

// Bird inspection: bounded pose change between two supplied illustrations.
const pose = {
  woodpecker: {
    eyebrow: 'Tree · Bird model', accent: 'fp-wood',
    rest: ['/artwork/B06_W01_woodpecker-perched.png', 'Red-headed Woodpecker perched on a branch with wings folded'],
    open: ['/artwork/B06_W02_woodpecker-flying.png', 'Red-headed Woodpecker with wings spread, showing large white wing patches'],
    labels: ['Spread wings', 'Fold wings'],
    notes: ['Wings folded. Look for the all-red head and neck.', 'Wings spread. The big white wing patches are easy to spot in flight.']
  },
  swift: {
    eyebrow: 'Chimney · Bird model', accent: 'fp-swift',
    rest: ['/artwork/Chimney%20Swift%20in%20Flight-3.png', 'Chimney Swift gliding with long, swept-back wings'],
    open: ['/artwork/Ascending%20Chimney%20Swift%20Illustration-2.png', 'Chimney Swift climbing with wings raised'],
    labels: ['Raise wings', 'Sweep wings back'],
    notes: ['Gliding. Long, curved wings and a short tail help it catch insects in the air.', 'Wings raised. Chimney Swifts spend most of their day flying.']
  }
};
const bird = $('#bird');
const art = $('#bird-art');
const wings = $('#bird-wings');
let current = 'woodpecker';
let opener;

function render(spread) {
  const data = pose[current];
  const [src, alt] = spread ? data.open : data.rest;
  art.src = src;
  art.alt = alt;
  art.classList.toggle('spread', spread);
  wings.setAttribute('aria-pressed', String(spread));
  wings.textContent = data.labels[spread ? 1 : 0];
  $('#bird-pose').textContent = data.notes[spread ? 1 : 0];
}

function inspect(id, button) {
  current = id;
  opener = button;
  const data = pose[id];
  bird.className = 'closeup ' + data.accent;
  $('#bird-eyebrow').textContent = data.eyebrow;
  $('#bird-title').textContent = birds[id].name;
  $('#bird-habitat').textContent = birds[id].habitat;
  $('#bird-food').textContent = birds[id].food;
  render(false);
  bird.hidden = false;
  sync();
  $('#bird-back').focus();
}
const toggle = () => render(wings.getAttribute('aria-pressed') !== 'true');
wings.onclick = toggle;
art.onclick = toggle;
$('#open-woodpecker').onclick = event => inspect('woodpecker', event.currentTarget);
$('#open-swift').onclick = event => inspect('swift', event.currentTarget);
$('#bird-back').onclick = () => {
  bird.hidden = true;
  sync();
  opener?.focus();
};

// Bring a newly earned fact card into view inside its close-up.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
for (const card of document.querySelectorAll('#maze-card,#pull-card')) {
  new MutationObserver(() => {
    if (!card.hidden) card.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
  }).observe(card, { attributes: true, attributeFilter: ['hidden'] });
}

// Fact-card box: open the arch at its card shelf.
$('#open-cards').onclick = () => {
  $('#open-arch').click();
  $('#find-cards').click();
};

// Narrow or portrait screens pan the full artwork sideways. Start centred.
function centre() {
  if (scene.scrollWidth > scene.clientWidth) scene.scrollLeft = (scene.scrollWidth - scene.clientWidth) / 2;
}
$('.scene-image').decode?.().then(centre, centre);
addEventListener('resize', centre);
