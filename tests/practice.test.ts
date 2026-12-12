import assert from 'node:assert/strict';
import test from 'node:test';
import { CHAIN_SECONDS, PracticeRound, SWEEP_BONUS } from '../src/game/practice.ts';
import { BOMB_CAPACITY } from '../src/game/weapons.ts';
import { GUN_CAPACITY } from '../src/game/gun.ts';

for (const capacity of [BOMB_CAPACITY, GUN_CAPACITY]) {
  test(`a five-pad chain within the first ${capacity} actions earns exactly one sweep bonus`, () => {
    const round = new PracticeRound();
    const ids: string[] = [];
    let score = 0;
    for (let i = 1; i <= 5; i++) {
      round.spend(i === 5 ? capacity - 4 : 1);
      ids.unshift(String(i));
      const award = round.award(ids, 5, capacity);
      assert.equal(award, i * 100 + (i === 5 ? SWEEP_BONUS : 0));
      score += award;
      assert.equal(round.award([...ids].reverse(), 5, capacity), 0);
      assert.equal(round.snapshot().award, award);
      round.tick(CHAIN_SECONDS - 1);
    }
    assert.equal(score, 1750);
    assert.equal(round.snapshot().bonus + 500, score);
    assert.equal(round.snapshot().sweep, true);
    assert.equal(round.snapshot().uses, capacity);
    assert.equal(round.snapshot().best, 5);
  });

  test(`clearing after more than ${capacity} actions still awards the chain but no sweep`, () => {
    const round = new PracticeRound();
    round.spend(capacity + 1);
    assert.equal(round.award(['a', 'a', 'b'], 5, capacity), 300);
    assert.equal(round.award(['a', 'b', 'c', 'd', 'e'], 5, capacity), 1200);
    assert.equal(round.snapshot().sweep, false);
    assert.equal(round.snapshot().bonus, 1000);
  });
}

test('only simulation ticks age the chain, and duplicate hits cannot refresh it', () => {
  const round = new PracticeRound();
  round.spend(2);
  round.award(['first', 'second'], 5, 6);
  for (let i = 0; i < 60 * 29; i++) round.tick(1 / 60);
  const paused = round.snapshot();
  assert.equal(paused.award, 0);
  assert.equal(round.award(['first'], 5, 6), 0);
  round.tick(0);
  assert.deepEqual(round.snapshot(), paused);
  for (let i = 0; i < 60; i++) round.tick(1 / 60);
  assert.equal(round.snapshot().remaining, 0);
  assert.equal(round.snapshot().chain, 0);
  round.spend(1);
  assert.equal(round.award(['first', 'second', 'third'], 5, 6), 100);
  assert.equal(round.snapshot().best, 2);
  assert.equal(new PracticeRound().snapshot().uses, 0);
});
