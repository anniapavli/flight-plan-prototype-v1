export const limit = 112;
export const threshold = 36;

export function extension(delta) {
  return Math.max(0, Math.min(delta, limit));
}

// A critically damped return, normalized to end exactly at rest.
export function remaining(t) {
  const decay = x => (1 + 8*x) * Math.exp(-8*x);
  return (decay(t) - decay(1)) / (1 - decay(1));
}

// The velocity term starts and finishes at zero displacement.
// Limit its influence near both mechanical stops.
export function returnDistance(start, velocity, t, duration) {
  const impulse = Math.max(-4*start, Math.min(4*(limit-start), velocity*duration));
  return extension(start*remaining(t) + impulse*t*(1-t)*Math.exp(-8*t));
}
