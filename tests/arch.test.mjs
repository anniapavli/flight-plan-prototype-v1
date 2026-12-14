import test from 'node:test';
import assert from 'node:assert/strict';
import {createCollection, missionFor} from '../src/logic/arch.js';

test('cards can be previewed and earned independently during a visit',()=>{
  const cards = createCollection();
  assert.match(cards.label('woodpecker'),/Guide the Beetle/);
  cards.earn('woodpecker');
  cards.earn('woodpecker');
  assert.equal(cards.label('woodpecker'),'Collected');
  assert.match(cards.label('swift'),/Pull for Insects/);
  cards.earn('swift');
  assert.equal(cards.label('swift'),'Collected');
  assert.match(createCollection().label('swift'),/Preview/);
});

test('mobile routes select only supported birds',()=>{
  assert.equal(missionFor('#mobile'),null);
  assert.equal(missionFor('#mobile/woodpecker'),'woodpecker');
  assert.equal(missionFor('#mobile/swift'),'swift');
  assert.equal(missionFor('#mobile/unknown'),null);
});
