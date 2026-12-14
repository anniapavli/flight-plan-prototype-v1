import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, createFoodMatchState, attemptMatch, resetFoodMatch, isFoodMatchComplete } from '../src/logic/foodMatch.js';
const ids = ['beetle','acorn','berries'];

test('V1 contains precisely three correctly identified food pairs',()=>{
 assert.deepEqual(FOODS.map(f=>f.id),ids);
 assert.ok(FOODS.every(f=>f.name&&f.fact));
});
test('initially zero matches and incomplete',()=>{
 const st=createFoodMatchState();
 assert.deepEqual(st.matched,[]);
 assert.equal(isFoodMatchComplete(st),false);
});
test('matching halves join; mismatch does not advance',()=>{
 const init=createFoodMatchState();
 const mismatch=attemptMatch(init,'beetle','berries');
 assert.deepEqual(mismatch.matched,[]);
 assert.equal(isFoodMatchComplete(mismatch),false);
 const matched=attemptMatch(mismatch,'beetle','beetle');
 assert.deepEqual(matched.matched,['beetle']);
 assert.deepEqual(init.matched,[],'original state must remain unchanged');
});
test('duplicate match never adds extra progress',()=>{
 let state=createFoodMatchState();
 state=attemptMatch(state,'beetle','beetle');
 state=attemptMatch(state,'beetle','beetle');
 assert.deepEqual(state.matched,['beetle']);
});
test('all three match, then reset',()=>{
 let state=createFoodMatchState();
 for(const id of ids) state=attemptMatch(state,id,id);
 assert.equal(isFoodMatchComplete(state),true);
 assert.equal(state.matched.length,3);
 const reset=resetFoodMatch();
 assert.deepEqual(reset.matched,[]);
 assert.equal(isFoodMatchComplete(reset),false);
});

test('invalid pairs give feedback and preserve earlier joins', () => {
  const state = attemptMatch(createFoodMatchState(), 'acorn', 'acorn');
  for (const id of ['', undefined, 'seed', 'toString']) {
    const next = attemptMatch(state, id, id);
    assert.deepEqual(next.matched, ['acorn']);
    assert.match(next.feedback, /try another/i);
  }
  assert.equal(isFoodMatchComplete({ matched: ['acorn', 'berries', 'berries'] }), false);
  assert.equal(resetFoodMatch().feedback, '');
});
