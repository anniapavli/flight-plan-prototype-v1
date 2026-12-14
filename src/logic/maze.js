// Board coordinates in SVG units. Split every channel at each junction.
export const nodes = {
  start: [50,370], fork: [210,370], bend: [210,210],
  middle: [370,210], top: [370,50], cavity: [530,50],
  east: [530,370], elbow: [530,210], shortEnd: [450,210],
  west: [50,210], corner: [50,50], longEnd: [210,50]
};
export const edges = [
  ['start','fork'], ['fork','bend'], ['bend','middle'],
  ['middle','top'], ['top','cavity'],
  ['fork','east'], ['east','elbow'], ['elbow','shortEnd'],
  ['bend','west'], ['west','corner'], ['corner','longEnd']
];

const clamp = (v,a,b) => Math.max(Math.min(a,b), Math.min(Math.max(a,b),v));
const distance = ([x,y],[u,v]) => Math.hypot(x-u,y-v);
function project([x,y], [a,b]) {
  const [u,v] = nodes[a], [w,z] = nodes[b];
  return [clamp(x,u,w), clamp(y,v,z)];
}

export function exits(point) {
  const options = {};
  for (const edge of edges) {
    if (distance(point,project(point,edge)) !== 0) continue;
    for (const name of edge) {
      const [x,y] = nodes[name];
      const dx = x-point[0], dy = y-point[1];
      if (dx || dy) options[dx ? (dx>0?'Right':'Left') : (dy>0?'Down':'Up')] = nodes[name];
    }
  }
  return options;
}

// Only consider the channel under the token. At a turn, a small catch
// region seats the token on the junction before it can change direction.
function follow(point, aim) {
  let best = point;
  let error = distance(point,aim);
  if (error > 38) return point;
  if (error <= 16 && Object.values(nodes).includes(point)) return point;
  for (const end of Object.values(exits(point))) {
    if (distance(end,aim) <= 16) return end;
    const next = point.map((v,i) => clamp(aim[i],v,end[i]));
    if (distance(next,aim) < error) {
      best = next;
      error = distance(next,aim);
    }
  }
  return best;
}

export function trace(point, from, to) {
  // Sample sparse events so a fast swipe cannot skip a wall.
  const steps = Math.ceil(distance(from,to)/4);
  for (let i=1; i<=steps; i++) {
    const aim = from.map((v,k) => v+(to[k]-v)*i/steps);
    point = follow(point,aim);
    if (distance(point,nodes.cavity) <= 16) return nodes.cavity;
  }
  return point;
}
