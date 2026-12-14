import { reveal } from './feedback.js';
import * as wood from './logic/woodpecker.js';
import * as swift from './logic/swift.js';
import { birds } from './logic/arch.js';
import { sky } from './swift.js';
import { FOODS } from './logic/foodMatch.js';

/* View layer for the two phone missions. Game rules live in src/logic/*.js and are unchanged;
   this file only renders them with the Flight Plan design-system components. */

const root = document.querySelector('#wood');
const get = selector => root.querySelector(selector);
const scene = get('#w-scene');
const next = get('#w-next');
const read = get('#w-read');
const heading = get('h1');
const help = get('#w-help');
const question = get('.m-question');
const feedback = get('#w-feedback');
const result = get('#w-result');
const actions = get('#w-actions');
const overall = get('#overall');
const returnLink = document.querySelector('#return-physical');
const DS = '/design-system/assets/';

const woodTitles = ['Meet the Red-headed Woodpecker','Gather food','Find habitat','Protect the bird','Mission complete!'];
const swiftTitles = ['Meet the Chimney Swift','Find habitat','Gather food','Protect the bird','Mission complete!'];

// Supplied artwork for each mission. Pictures are decorative; the text beside them says the same.
const ART = {
  woodpecker: {
    hero: DS+'Birds/hero-wood.jpg', portrait: DS+'Birds/pt-wood.jpg',
    bg: ['bg-woodland','bg-woodland','bg-woodland','bg-construction','bg-woodland'],
    steps: ['Gather food','Find habitat','Protect the bird'],
    // Fallen trunk: no dedicated asset; the fallen log from wt-remove is cropped (flagged in BUILD_STATUS).
    sites: [[DS+'Icons/wt-remove.jpg','50% 50%','scale(1.75)','22% 76%'],[DS+'Icons/tree-dead.jpg','50% 78%'],[DS+'Icons/tree-young.jpg','50% 40%']],
    responses: [DS+'Icons/wt-wild.jpg', DS+'Icons/wt-clear.jpg', DS+'Icons/wt-remove.jpg'],
    banner: DS+'Banners/banner-bulldozer.jpg', threat: 'Urban development',
    alert: ['The city may remove this nesting tree for new development.', 'Without it, the woodpecker loses its nesting cavity. Choose how to respond.'],
    intro: 'This woodpecker raises its young in a tree cavity. Help it gather food, find a nesting tree and respond when development threatens its home.',
    wins: ['Great foraging!','Great home!','Great plan!'],
    lines: [() => 'You filled the tray with an insect, a nut and fruit.', s => s.feedback, s => s.feedback],
    facts: [birds.woodpecker.food, birds.woodpecker.habitat, birds.woodpecker.action],
    done: '<p>Well done! You helped plan a safer future for a nesting bird.</p><ul class="m-takeaways" aria-label="Three takeaways"><li>Insects, nuts and fruit provide food.</li><li>Mature trees can shelter nests in cavities.</li><li>Work with landowners and wildlife experts to assess safe ways to protect habitat.</li></ul>'
  },
  swift: {
    hero: DS+'Birds/hero-swift.jpg', portrait: DS+'Birds/pt-swift.jpg',
    bg: ['bg-dusk','bg-rooftops','bg-dusk','bg-fields','bg-dusk'],
    steps: ['Find habitat','Gather food','Protect the bird'],
    sites: [[DS+'Icons/nest-capped.jpg','50% 50%'],[DS+'Icons/nest-open.jpg','50% 50%'],[DS+'Icons/nest-flue.jpg','50% 50%']],
    // "Ignore the situation" has no dedicated icon; a calm crop of bg-fields stands in (flagged in BUILD_STATUS).
    responses: [DS+'Icons/st-flowers.jpg', DS+'Backgrounds/bg-fields.jpg', DS+'Icons/st-spray.jpg'],
    banner: DS+'Banners/banner-sprayer.jpg', threat: 'Insecticide spraying',
    alert: ['Someone nearby is spraying insecticide.', 'Fewer insects remain for the swift to catch. Choose how to respond.'],
    intro: 'Chimney Swifts cling to vertical walls and feed in flight. Help a swift find a nesting site, gather flying insects and respond to a threat to its food supply.',
    wins: ['Great home!','Great catch!','Great plan!'],
    lines: [s => s.feedback, () => swift.goal+' of '+swift.goal+' flying insects caught.', s => s.feedback],
    facts: [birds.swift.habitat, birds.swift.food, birds.swift.action],
    done: '<p>Well done! You explored how to support a Chimney Swift.</p><ul class="m-takeaways" aria-label="Three takeaways"><li>Swifts need accessible nesting spaces with rough walls.</li><li>They catch flying insects in the air.</li><li>Reducing unnecessary insecticide use can help protect their food supply.</li></ul>'
  }
};
const waiting = { // Disabled primary button says what to do (design system: Pick one to continue).
  woodpecker: ['','Find three foods','Choose a nesting tree','Choose a response'],
  swift: ['','Choose a nesting site','Catch four insects','Choose a response']
};
const FOOD_ART = {beetle:'/artwork/B02_F02_beetle-whole-master.png.png', acorn:'/artwork/B02_F03_acorn-whole-master.png', berries:'/artwork/B02_F04_berries-whole-master.png'};

const states = {woodpecker:wood.initial(),swift:swift.initial()};
const alertSeen = {woodpecker:false,swift:false};
const completed = new Set();
let id, state, isSwift, sites, responses, titles, ready, update, art;
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
const position = () => isSwift ? state.site : state.tree;
const habitatStage = () => isSwift ? 1 : 2;
let route;
let speech;
const synth = window.speechSynthesis;

function setReadLabel(text) { read.setAttribute('aria-label', text); read.title = text; }
export function stopReading() {
  if (speech) synth.cancel();
  speech = null;
  read.setAttribute('aria-pressed','false');
  setReadLabel(read.disabled ? 'Read aloud is not available in this browser' : 'Read aloud');
}
read.disabled = !synth || !window.SpeechSynthesisUtterance;
stopReading();
read.onclick = () => {
  if (speech) return stopReading();
  const text = [...scene.children].map(el => el.classList.contains('panorama')
    ? sites[position()][0] : el.hidden ? '' : el.innerText);
  const extra = result.hidden ? [] : [get('#w-result-title').innerText, get('#w-fact').innerText];
  const line = new SpeechSynthesisUtterance([heading.innerText, help.innerText, ...text, feedback.innerText, ...extra].filter(Boolean).join('. '));
  speech = line;
  read.setAttribute('aria-pressed','true');
  setReadLabel('Stop reading');
  line.onend = line.onerror = event => {
    if (speech !== line) return;
    speech = null;
    read.disabled = event.type === 'error';
    stopReading();
  };
  synth.speak(line);
};

const img = (src, cls='', pos) => '<img class="'+cls+'" src="'+src+'" alt="" draggable="false"'+(pos?' style="object-position:'+pos+'"':'')+'>';

function sheet(body) {
  return '<div class="m-hero fp-hero-disc">'+img(art.hero)+'</div><div class="fp-sheet m-sheet"><div class="m-sheet__title"></div>'+body+'</div>';
}
function steps(current) {
  return '<ol class="fp-steps">'+art.steps.map((label,i) =>
    '<li class="fp-step'+(i===current?' is-current':'')+'"'+(i===current?' aria-current="step"':'')+'><span class="fp-step__num">'+(i+1)+'</span><span class="fp-step__label">'+label+'</span></li>').join('')+'</ol>';
}

function foodScene() {
  const items = [...FOODS,{id:'stone',name:'Stone'}];
  return '<div class="woods forage m-field">'+items.map(item =>
    '<button data-item="'+item.id+'" class="m-food"><span aria-hidden="true" class="m-food__disc">'+
      (FOOD_ART[item.id] ? img(FOOD_ART[item.id]) : '<span class="shape stone"><i></i></span>')+
    '</span><span class="m-food__name">'+item.name+'</span></button>'
  ).join('')+'</div>'+
  '<div class="m-tray"><div class="m-tray__slots" aria-hidden="true">'+FOODS.map(f=>'<span data-slot="'+f.id+'"></span>').join('')+'</div><p id="w-tray" aria-live="polite"></p></div>';
}

function habitat() {
  const zoom = i => art.sites[i][2] ? ' style="transform:'+art.sites[i][2]+';transform-origin:'+art.sites[i][3]+'"' : '';
  return '<div class="woods panorama m-pan"><div class="track">'+sites.map(([name],i)=>
      '<button data-tree="'+i+'" aria-label="Inspect '+name+'"><span class="m-site"><span class="m-site__frame">'+img(art.sites[i][0],'m-site__img',art.sites[i][1]).replace('<img ','<img'+zoom(i)+' ')+'</span><span class="m-site__name">'+name+'</span></span></button>'
    ).join('')+'</div></div>'+
    '<div class="w-tools m-pager"><button id="w-left" class="fp-icon-btn" aria-label="Look left"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span id="w-location" aria-live="polite"></span><button id="w-right" class="fp-icon-btn" aria-label="Look right"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>'+
    '<div id="w-clue" class="m-clue"><p></p><button id="w-choose" class="fp-btn fp-btn--sm">Choose this '+(isSwift?'site':'tree')+'</button></div>';
}

const alertIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.5"/></svg>';
const pinIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-5-7-11a7 7 0 0 1 14 0c0 6-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
function alertCard() {
  return '<div class="fp-alert m-alert"><span class="fp-chip">'+alertIcon+'Threat!</span><div class="m-alert__title"></div>'+
    '<div class="fp-alert__art">'+img(art.banner)+'</div>'+
    '<div class="fp-alert__row"><span class="fp-alert__icon">'+alertIcon+'</span><span>'+art.alert[0]+'</span></div>'+
    '<div class="fp-alert__row"><span class="fp-alert__icon">'+pinIcon+'</span><span>'+art.alert[1]+'</span></div></div>'+
    '<button id="w-respond" class="fp-btn fp-btn--ember m-respond">Respond to the threat</button>';
}
function choices() {
  const check = '<span class="fp-choice__check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  return '<div class="m-choices">'+responses.map(([label],i)=>
    '<button class="fp-choice" data-response="'+i+'" aria-pressed="false"><span class="fp-choice__thumb">'+img(art.responses[i],'',i===1&&isSwift?'50% 62%':'')+'</span><span class="fp-choice__text"><span class="fp-choice__title">'+label+'</span></span>'+check+'</button>'
  ).join('')+'</div>';
}

// Move a persistent element (focus/handlers intact) to where this screen needs it.
const place = (el, parent) => { if (el.parentNode !== parent) parent.append(el); };

function sync() {
  const s = state;
  const i = s.stage;
  // Progress pill
  const done = i===4 ? 3 : Math.max(0,i-1) + (i>=1 && i<=3 && ready(s) ? 1 : 0);
  root.querySelectorAll('.fp-progress__seg').forEach((seg,n) => seg.classList.toggle('is-done', n < done));
  get('#w-segs').setAttribute('aria-label', done+' of 3 challenges done');

  if (isSwift && i===2) {
    for (const b of scene.querySelectorAll('[data-catch]')) b.hidden = s.caught.includes(Number(b.dataset.catch));
    get('#caught').textContent = s.caught.length+' of '+swift.goal+' caught';
    get('.flight').classList.toggle('paused',paused);
    get('#pause-flight').textContent = paused ? 'Move insects' : 'Pause insects';
    get('#pause-flight').hidden = s.caught.length === swift.goal;
  }
  if (!isSwift && i === 1) {
    for (const b of scene.querySelectorAll('[data-item]')) b.hidden = s.foods.includes(b.dataset.item);
    const names = s.foods.map(f => FOODS.find(x=>x.id===f).name);
    get('#w-tray').textContent = 'Tray · '+names.length+' of 3 found'+(names.length ? ' — '+names.join(', ') : '');
    for (const slot of scene.querySelectorAll('[data-slot]')) {
      const has = s.foods.includes(slot.dataset.slot);
      if (has && !slot.firstChild) slot.innerHTML = img(FOOD_ART[slot.dataset.slot]);
      if (!has) slot.innerHTML = '';
      slot.classList.toggle('is-filled', has);
    }
  }
  if (i === habitatStage()) {
    const index = position();
    get('.track').style.transform = 'translateX('+(-100*index)+'%)';
    for (const b of scene.querySelectorAll('[data-tree]')) b.inert = Number(b.dataset.tree)!==index;
    get('#w-location').textContent = (isSwift?'Building ':'Tree ')+(index+1)+' of 3';
    get('#w-left').disabled = index === 0 || s.chosen;
    get('#w-right').disabled = index === 2 || s.chosen;
    get('#w-clue').hidden = !s.inspected || s.chosen;
    get('#w-clue p').textContent = sites[index][1];
    get('#w-choose').hidden = s.chosen;
  }
  if (i === 3 && alertSeen[id]) {
    for (const b of scene.querySelectorAll('[data-response]')) b.disabled = s.protected;
  }
  feedback.textContent = s.feedback || (i===3 && s.protected ? responses[0][1] : '');

  // A wrong pick explains itself in a hint bubble; progress notes sit in a cream note.
  const win = i>=1 && i<=3 && ready(s);
  const isHint = !win && !!s.feedback && (i===habitatStage() || i===3 || (!isSwift && i===1 && !FOODS.some(f=>s.feedback.startsWith(f.name))));
  feedback.className = isHint ? 'fp-hint m-note' : 'm-note';

  // Result dialog: the challenge's one way on.
  result.hidden = !win;
  if (win) {
    const k = i-1;
    get('#w-result-title').textContent = art.wins[k];
    feedback.textContent = art.lines[k](s) || feedback.textContent;
    feedback.className = 'fp-result__line';
    place(feedback, get('.fp-result'));
    get('#w-fact').before(feedback);
    get('#w-fact img').src = art.portrait;
    get('#w-fact .fp-fact__text').textContent = art.facts[k];
    place(next, get('#w-result-action'));
  } else {
    if (feedback.parentNode !== root) result.before(feedback);
    if (i>=1 && i<=3) place(next, actions);
  }
  next.disabled = i !== 4 && !ready(s);
  next.textContent = next.disabled ? waiting[id][i] : ['Start challenge 1','Next challenge','Next challenge','Finish mission',isSwift?'Play the woodpecker mission':'Play the swift mission'][i];
  if (i===4 && completed.size===2) next.textContent = 'Finish Flight Plan';
  actions.hidden = (i===3 && !alertSeen[id]) || win || i===0 || i===4;
}

function act(action,value) {
  stopReading();
  const previous = state;
  const oldPosition = position();
  state = states[id] = update(state,action,value);
  if (action==='restart') { completed.delete(id); alertSeen[id] = false; }
  if (state.stage===4) completed.add(id);
  if (state.stage !== previous.stage || action==='restart') return render();
  sync();
  if (state.feedback !== previous.feedback) reveal(feedback);
  if (!ready(previous) && ready(state)) {
    next.focus({preventScroll:true});
  }
  else if (action==='inspect' && !state.chosen) {
    get('#w-choose').focus({preventScroll:true});
    get('#w-clue').scrollIntoView({block:'nearest'});
  }
  else if (action==='look' && position()!==oldPosition) get('[data-tree="'+position()+'"]').focus({preventScroll:true});
  else if (action==='catch') get('[data-catch]:not([hidden])')?.focus({preventScroll:true});
  else if (action==='collect' && state.foods.length>previous.foods.length) get('[data-item]:not([hidden])').focus({preventScroll:true});
  if (state.stage===3 && action==='respond') for (const b of scene.querySelectorAll('[data-response]')) b.setAttribute('aria-pressed', String(Number(b.dataset.response)===value));
  // On short screens a retry explanation can fall below the last visible choice.
  if (state.feedback && !ready(state)) feedback.scrollIntoView({block:'nearest'});
}

function enablePan() {
  const area = get('.panorama');
  const track = get('.track');
  let drag;
  let suppressTap = false;

  area.onpointerdown = e => {
    if (drag || !e.isPrimary || e.button!==0 || state.chosen) return;
    // A second gesture can catch the track anywhere during its settle.
    const offset = track.getBoundingClientRect().left-area.getBoundingClientRect().left;
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,offset,width:area.clientWidth};
    suppressTap = false;
    track.classList.add('panning');
    track.style.transform = 'translateX('+offset+'px)';
    (e.target.closest('button') || area).setPointerCapture(e.pointerId);
  };
  function settle() {
    drag = null;
    track.classList.remove('panning');
    sync();
  }
  area.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX-drag.x;
    const dy = e.clientY-drag.y;
    if (!suppressTap && Math.max(Math.abs(dx),Math.abs(dy))<7) return;
    if (!suppressTap && Math.abs(dy)>Math.abs(dx)) {
      suppressTap = true;
      settle();
      return;
    }
    suppressTap = true;
    const x = Math.max(-(sites.length-1)*drag.width,Math.min(0,drag.offset+dx));
    track.style.transform = 'translateX('+x+'px)';
  };
  area.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    const delta = drag.x-e.clientX;
    drag = null;
    track.classList.remove('panning');
    if (Math.abs(delta)>30) {
      suppressTap = true;
      act('look',position()+Math.sign(delta));
    } else sync();
  };
  area.onpointercancel = area.onlostpointercapture = e => {
    if (drag?.id === e.pointerId) {
      suppressTap = true;
      settle();
    }
  };
  area.onclick = e => {
    if (e.target.closest('[data-tree]') && (!suppressTap || !e.detail)) act('inspect');
  };
  get('#w-left').onclick = () => act('look',position()-1);
  get('#w-right').onclick = () => act('look',position()+1);
  get('#w-choose').onclick = () => act('choose');
}

function render() {
  const i = state.stage;
  get('#w-progress').textContent = i===0 ? 'Mission intro' : i===4 ? 'Mission complete' : 'Challenge '+i+' of 3';
  root.dataset.bird = id;
  root.dataset.step = i;
  root.className = 'm-mission '+(isSwift ? 'fp-swift' : 'fp-wood');
  root.closest('#mission').dataset.step = i;
  get('#w-bg').src = DS+'Backgrounds/'+art.bg[i]+'.jpg';
  actions.before(overall);
  overall.hidden = i!==4 || completed.size!==2;
  returnLink.textContent = i===4 ? 'Finish Flight Plan' : 'Return to exhibition';
  returnLink.hidden = i===4 && completed.size===2; // the primary button already finishes
  heading.textContent = titles[i];
  get('#w-restart').hidden = i===0 && (isSwift ? !state.inspected : !state.foods.length);
  help.textContent = '';
  question.hidden = i===0 || i===4 || (i===3 && !alertSeen[id]);
  heading.className = 'fp-question__title';
  question.prepend(heading);
  place(next, actions);

  if (i===0) {
    scene.innerHTML = sheet('<p class="fp-sheet__body">'+art.intro+'</p>'+steps(0)+'<div class="m-sheet__action"></div>');
  }
  if (!isSwift && i===1) {
    help.textContent = 'Tap three foods in the woods to fill the tray.';
    scene.innerHTML = foodScene();
    for (const b of scene.querySelectorAll('[data-item]')) b.onclick = () => act('collect',b.dataset.item);
  }
  if (isSwift && i===2) {
    help.textContent = 'Tap the flying insects. Four is the goal for this activity, not a daily diet.';
    scene.innerHTML = sky();
    get('#pause-flight').onclick = () => { paused = !paused; sync(); };
    for (const b of scene.querySelectorAll('[data-catch]')) b.onclick = () => act('catch',Number(b.dataset.catch));
  }
  if (i===habitatStage()) {
    help.textContent = 'Swipe or use the arrows. '+(isSwift ? 'Tap a building to inspect its chimney.' : 'Tap a tree to inspect it for a nesting cavity.');
    scene.innerHTML = habitat();
    enablePan();
  }
  if (i===3 && !alertSeen[id]) {
    scene.innerHTML = alertCard();
    heading.textContent = art.threat;
    heading.className = 'fp-alert__title';
    get('.m-alert__title').append(heading);
    get('#w-respond').onclick = () => { alertSeen[id] = true; render(); get('[data-response]')?.focus({preventScroll:true}); };
  } else if (i===3) {
    heading.textContent = isSwift ? 'How could you help the swift?' : 'What would you suggest?';
    help.textContent = 'Tap the plan you would choose.';
    scene.innerHTML = choices();
    for (const b of scene.querySelectorAll('[data-response]')) b.onclick = () => act('respond',Number(b.dataset.response));
  }
  if (i===4) {
    scene.innerHTML = sheet(art.done+'<div class="m-sheet__action"></div>');
    get('.m-sheet__action').append(overall);
  }
  if (i===0 || i===4) {
    heading.className = '';
    get('.m-sheet__title').append(heading);
    get('.m-sheet__action').append(next);
  }
  sync();
  root.closest('.phone').scrollTop = 0;
  heading.focus({preventScroll:true});
  reveal(scene);
}

get('#w-back').onclick = () => state.stage===0 ? route('#mobile') : (state.stage===3 && alertSeen[id] && !state.protected ? (alertSeen[id]=false, render()) : act('back'));
get('#w-restart').onclick = () => act('restart');
next.onclick = () => state.stage===4 ? (completed.size===2 ? returnLink.click() : route(isSwift?'#mobile/woodpecker':'#mobile/swift')) : act('next');
export function showMission(birdId,navigate) {
  id = birdId;
  state = states[id];
  isSwift = id==='swift';
  art = ART[id];
  titles = isSwift ? swiftTitles : woodTitles;
  sites = isSwift ? swift.sites : wood.trees;
  ({ready,update,responses} = isSwift ? swift : wood);
  route = navigate;
  render();
}
