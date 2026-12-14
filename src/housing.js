import { sync } from './exhibit.js';
const housing = document.querySelector('#housing');
const openHousing = document.querySelector('#open-housing');
const summary = housing.querySelector('#housing-summary');
const panels = [...housing.querySelectorAll('article')];
const explored = new Set();

function setOpen(panel, open) {
  const button = panel.querySelector('button');
  const info = panel.querySelector('.inside');
  if (open) explored.add(panel);
  button.setAttribute('aria-expanded', String(open));
  button.querySelector('.grip').textContent = open ? 'Close flap' : 'Lift flap';
  button.querySelector('.visited').textContent = explored.has(panel) ? 'Explored' : '';
  info.setAttribute('aria-hidden', String(!open));
  summary.hidden = explored.size !== panels.length;
}

for (const panel of panels) {
  const info = panel.querySelector('.inside');
  const button = document.createElement('button');
  button.className = 'flap';
  button.setAttribute('aria-controls', info.id);
  button.innerHTML = '<span class="cover"></span><span class="visited"></span><span class="grip"></span>';
  button.querySelector('.cover').textContent = panel.querySelector('h2').textContent;
  button.setAttribute('aria-labelledby', info.id + '-title ' + info.id + '-action ' + info.id + '-visited');
  panel.querySelector('h2').id = info.id + '-title';
  button.querySelector('.grip').id = info.id + '-action';
  button.querySelector('.visited').id = info.id + '-visited';
  panel.insertBefore(button, info);
  button.onclick = () => setOpen(panel, button.getAttribute('aria-expanded') !== 'true');
  setOpen(panel, false);
}

housing.querySelector('#housing-reset').onclick = () => {
  explored.clear();
  panels.forEach(panel => setOpen(panel, false));
};

function showHousing(show) {
  housing.hidden = !show;
  sync();
  (show ? housing.querySelector('#housing-back') : openHousing).focus();
}
openHousing.onclick = () => showHousing(true);
housing.querySelector('#housing-back').onclick = () => showHousing(false);
