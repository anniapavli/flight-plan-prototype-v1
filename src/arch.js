import { reveal } from './feedback.js';
import { showMission, stopReading } from './mission.js';
import { birds, createCollection, missionFor } from './logic/arch.js';
import { sync } from './exhibit.js';

const $ = selector => document.querySelector(selector);
const collection = createCollection();
const dialog = $('#card-detail');
const arch = $('#arch');
const mobile = $('#mobile');
let current;
let back;
let transition;

// All progress belongs to this page visit. Reload only after explicit confirmation.
const restart = $('#visit-reset');
$('.exhibition').addEventListener('click', event => {
  if (event.target.closest('button')) restart.hidden = false;
});
restart.onclick = () => {
  if (confirm('Clear both missions, all activities and collected cards for a new visitor?')) {
    window.scrollTo(0,0);
    location.reload();
  }
};
$('#find-cards').onclick = () => {
  const first = $('.pair button');
  first.focus({preventScroll:true});
  first.scrollIntoView({block:'center'});
};

function exhibition(show) {
  $('.exhibition').hidden = $('header').hidden = !show;
}

function showArch() {
  arch.hidden = false;
  sync();
  $('#arch-back').focus();
}

$('#open-arch').onclick = showArch;
$('#arch-back').onclick = () => {
  arch.hidden = true;
  sync();
  restart.hidden = false;
  $('#open-arch').focus();
};

function renderSide() {
  const bird = birds[current];
  $('#card-side').innerHTML = back
    ? '<h3>Back · How you can help</h3><p>'+bird.action+'</p>'
    : '<h3>Front · Food and shelter</h3><p>'+bird.habitat+'</p><p>'+bird.food+'</p>';
  $('#flip').textContent = back ? 'Flip to front' : 'Flip to back';
}
$('#flip').onclick = () => {
  back = !back;
  renderSide();
  reveal($('#card-side'));
  $('#card-side').scrollIntoView({block:'nearest'});
};
$('#close-card').onclick = () => dialog.close();

for (const [id,bird] of Object.entries(birds)) {
  const profile = document.createElement('article');
  profile.className = id;
  profile.innerHTML = '<span class="picture '+id+'" aria-hidden="true"></span><h2>'+bird.name+'</h2><p>'+bird.habitat+'</p><p>'+bird.food+
    '</p><p><strong>How to help</strong> · '+bird.action+'</p>';
  $('.profiles').append(profile);

  const card = document.createElement('button');
  card.innerHTML = '<span class="picture '+id+'" aria-hidden="true"></span><strong>'+bird.name+'</strong><span class="collection"></span>';
  const label = card.querySelector('.collection');
  label.textContent = collection.label(id);
  card.setAttribute('aria-haspopup','dialog');
  card.onclick = () => {
    current = id;
    back = false;
    $('#card-name').textContent = bird.name;
    $('.paper .picture').className = 'picture '+id;
    renderSide();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  $('.pair').append(card);

  const earned = $('[data-earned="'+id+'"]');
  earned.closest('article').addEventListener('collected', () => {
    collection.earn(id);
    label.textContent = collection.label(id);
  });
  earned.onclick = () => {
    earned.closest('section').hidden = true;
    showArch();
    card.focus();
    card.click();
  };

  // Mission card (design-system MissionCard): art panel, name, the three challenges, one Let's play button.
  const missionCard = document.createElement('div');
  const steps = id === 'swift' ? 'Find habitat · Gather food · Protect the bird' : 'Gather food · Find habitat · Protect the bird';
  missionCard.className = (id === 'swift' ? 'fp-swift' : 'fp-wood')+' fp-mission';
  missionCard.innerHTML = '<div class="fp-mission__art"><img src="/design-system/assets/Birds/m2-'+(id === 'swift' ? 'swift' : 'wood')+'.jpg" alt=""></div>'+
    '<div class="fp-mission__body"><h2 class="fp-mission__title">'+bird.name+'</h2><p class="fp-mission__meta">'+steps+'</p></div>';
  const choice = document.createElement('button');
  choice.className = 'fp-btn fp-btn--sm';
  choice.textContent = "Let's play";
  choice.setAttribute('aria-label', "Let's play: "+bird.name+' mission');
  choice.onclick = () => route('#mobile/'+id);
  missionCard.append(choice);
  $('#missions').append(missionCard);
}

function route(hash) {
  history.replaceState(null,'',location.pathname + location.search + hash);
  const id = missionFor(hash);
  $('#handoff').hidden = true;
  exhibition(false);
  mobile.hidden = false;
  $('#selection').hidden = !!id;
  stopReading();
  $('#mission').hidden = !id;
  $('#return-physical').textContent = 'Return to exhibition';
  $('#return-physical').hidden = false;
  $('#wood').hidden = !id;
  if (id) return showMission(id,route);
  $('.phone').scrollTop = 0;
  $('#selection h1').focus();
}

for (const qr of document.querySelectorAll('.qr')) {
  qr.onclick = () => {
    dialog.close();
    arch.hidden = true;
    sync();
    exhibition(false);
    $('#handoff').hidden = false;
    window.scrollTo(0,0);
    transition = setTimeout(() => route('#mobile'), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360);
  };
}
$('#choose-again').onclick = () => route('#mobile');
$('#return-physical').onclick = () => {
  stopReading();
  clearTimeout(transition);
  history.replaceState(null,'',location.pathname + location.search);
  mobile.hidden = true;
  exhibition(true);
  restart.hidden = false;
  $('#open-arch').focus();
};
if (location.hash === '#mobile' || location.hash.startsWith('#mobile/')) {
  exhibition(false);
  route(location.hash);
}
