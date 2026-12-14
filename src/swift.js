import { goal } from './logic/swift.js';

// Supplied flying-insect cut-outs (design-system/assets/Exhibit), one per lane.
const INSECTS = ['ins-moth','ins-fly','ins-gnat','ins-beetle'];

export function sky() {
  return `<div class="sky flight m-sky">${Array.from({length:goal},(_,i)=>
      `<div class="lane"><button data-catch="${i}" aria-label="Collect flying insect ${i+1}"><img src="/design-system/assets/Exhibit/${INSECTS[i%INSECTS.length]}.png" alt="" draggable="false"></button></div>`
    ).join('')}</div>
    <div class="w-tools m-catchbar"><strong id="caught" aria-live="polite"></strong><button id="pause-flight" class="m-pill">Pause insects</button></div>`;
}
