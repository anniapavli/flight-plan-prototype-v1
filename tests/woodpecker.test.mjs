import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, ready, update } from '../src/logic/woodpecker.js';

function gather(){
  let s=update(initial(),'next');
  for(const id of ['berries','stone','beetle','beetle','acorn']) s=update(s,'collect',id);
  return s;
}

test('only three different foods unlock the woodland',()=>{
  let s=update(initial(),'next');
  for(const id of ['stone','acorn','beetle','acorn']) s=update(s,'collect',id);
  assert.equal(update(s,'next').stage,1);
  assert.deepEqual(gather().foods,['berries','beetle','acorn']);
  assert.equal(ready(gather()),true);
});

test('inspect before choosing, retry unsuitable trees, then assess the threat',()=>{
  let s=update(gather(),'next');
  for(const index of [0,2,1]){
    s=update(s,'look',index);
    assert.equal(update(s,'choose').chosen,false);
    assert.equal(update(s,'next').stage,2);
    s=update(update(s,'inspect'),'choose');
    assert.equal(ready(s),index===1);
  }
  s=update(s,'next');
  for(const index of [1,2]){
    s=update(s,'respond',index);
    assert.ok(s.feedback);
    assert.equal(update(s,'next').stage,3);
  }
  s=update(update(s,'respond',0),'next');
  assert.equal(s.stage,4);
  for(let i=0;i<4;i++)s=update(s,'back');
  assert.equal(s.foods.length,3);
  for(let i=0;i<4;i++)s=update(s,'next');
  assert.equal(s.stage,4);
  assert.deepEqual(update(s,'restart'),initial());
});
