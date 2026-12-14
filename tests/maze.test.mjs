import test from 'node:test';
import assert from 'node:assert/strict';
import { nodes as n, exits, trace } from '../src/logic/maze.js';

test('a direct swipe or a swipe through a wall cannot reach the goal', () => {
  const p = trace(n.start,n.start,n.cavity);
  assert.equal(p[1],370);
  assert.equal(trace(n.middle,n.middle,n.fork)[1],210);
  assert.deepEqual(trace(n.middle,n.middle,[370,370]),n.middle);
  assert.deepEqual(trace(n.shortEnd,n.shortEnd,n.middle),n.shortEnd);
});

test('each dead end has one way back', () => {
  for (const [end,turn] of [[n.shortEnd,n.elbow],[n.longEnd,n.corner]]) {
    assert.deepEqual(Object.values(exits(end)),[turn]);
    assert.deepEqual(trace(end,end,turn),turn);
  }
});

test('dragging and arrows can follow the same route, including a partial release', () => {
  let p = trace(n.start,n.start,[120,375]);
  assert.deepEqual(p,[120,370]);
  for (const dir of ['Right','Up','Right','Up','Right']) {
    const end = exits(p)[dir];
    assert.ok(end);
    p = trace(p,p,end);
    assert.deepEqual(p,end);
  }
  assert.equal(p,n.cavity);
});
