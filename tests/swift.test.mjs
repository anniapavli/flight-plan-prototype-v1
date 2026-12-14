import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, update, ready } from '../src/logic/swift.js';

function habitat(){
  let s=update(initial(),'next');
  for(const site of [0,2,1]){
    s=update(s,'look',site);
    assert.equal(update(s,'choose').chosen,false);
    s=update(update(s,'inspect'),'choose');
    assert.equal(ready(s),site===1);
    assert.ok(s.feedback);
  }
  return s;
}
test('inspect each site and choose accessible rough masonry before collecting',()=>{
  const start=update(initial(),'next');
  assert.deepEqual(update(start,'next'),start);
  assert.deepEqual(update(start,'catch',0),start);
  assert.equal(update(habitat(),'next').stage,2);
});
test('only four distinct targets unlock protection',()=>{
  let s=update(habitat(),'next');
  for(const i of [0,1,2,1,0,4,-1,1.5])s=update(s,'catch',i);
  assert.deepEqual(s.caught,[0,1,2]);
  assert.equal(update(s,'next').stage,2);
  assert.equal(update(update(s,'catch',3),'next').stage,3);
});
test('retry decisions, finish, backtrack and reset',()=>{
  let s=update(habitat(),'next');
  for(let i=0;i<4;i++)s=update(s,'catch',i);
  s=update(s,'next');
  for(const i of [1,2]){
    s=update(s,'respond',i);
    assert.ok(s.feedback);
    assert.equal(update(s,'next').stage,3);
  }
  s=update(update(s,'respond',0),'next');
  assert.equal(s.stage,4);
  for(let i=0;i<4;i++)s=update(s,'back');
  for(let i=0;i<4;i++)s=update(s,'next');
  assert.equal(s.stage,4);
  assert.deepEqual(update(s,'restart'),initial());
});
