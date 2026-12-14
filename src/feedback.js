// Only animate new information. Rapid updates replace the prior effect.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const running = new WeakMap();
export function reveal(element) {
  running.get(element)?.cancel();
  if (reduced.matches || !element.animate || !element.textContent) return;
  running.set(element,element.animate([{opacity:.56},{opacity:1}],{duration:145,easing:'ease-out'}));
}
