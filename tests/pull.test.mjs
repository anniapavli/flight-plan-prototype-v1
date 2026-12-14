import test from 'node:test';
import assert from 'node:assert/strict';
import { extension, limit, threshold, remaining, returnDistance } from '../src/logic/pull.js';

test('cord travel is downward only and follows the pull up to the stop', () => {
  assert.equal(extension(-60),0);
  assert.equal(extension(0),0);
  assert.equal(extension(threshold),36);
  assert.equal(extension(65),65);
  assert.equal(extension(500),limit);
});

test('return settles at rest without overshoot', () => {
  assert.equal(remaining(0),1);
  for (let i=1;i<=100;i++) assert.ok(remaining(i/100)<remaining((i-1)/100));
  assert.equal(remaining(1),0);
});

test('an interrupted pull returns from its live offset and stays on the cord',()=>{
  for (const start of [0,15,55,limit]) {
    for (const speed of [-4,0,4]) {
      assert.equal(returnDistance(start,speed,0,390),start);
      assert.equal(returnDistance(start,speed,1,390),0);
      for(let i=1;i<100;i++){
        const y=returnDistance(start,speed,i/100,390);
        assert.ok(y>=0 && y<=limit);
      }
    }
  }
  assert.ok(returnDistance(55,-.3,.1,390)<returnDistance(55,.3,.1,390));
});
