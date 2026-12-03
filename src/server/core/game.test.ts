import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyMerge, checkPuzzle, newGame, type Puzzle } from './game.ts';
import { dayForPuzzleNumber, puzzleFor, puzzles } from './puzzles.ts';

const rainbow: Puzzle = {
  words: ['water', 'sky', 'sun'],
  target: 'rainbow',
  depth: 2,
  mergeBudget: 3,
  recipes: [
    { a: 'water', b: 'sky', result: 'rain', onPath: true },
    { a: 'rain', b: 'sun', result: 'rainbow', onPath: true },
    { a: 'sun', b: 'water', result: 'steam', onPath: false },
  ],
};

const play = (puzzle: Puzzle, pairs: [string, string][]) => {
  let state = newGame(puzzle);
  for (const [a, b] of pairs) {
    const res = applyMerge(puzzle, state, a, b);
    if (!res.ok) throw new Error(res.message);
    state = res.state;
  }
  return state;
};

describe('applyMerge', () => {
  it('wins by making the target', () => {
    const state = play(rainbow, [
      ['sky', 'water'],
      ['sun', 'rain'],
    ]);
    assert.equal(state.status, 'won');
    assert.deepEqual(state.pool, ['rainbow']);
    assert.deepEqual(
      state.history.map((h) => h.outcome),
      ['path', 'path']
    );
  });

  it('keeps the board on a decoy or no reaction, but uses a merge', () => {
    const state = play(rainbow, [
      ['sun', 'water'],
      ['sun', 'sky'],
    ]);
    assert.deepEqual(state.pool, ['water', 'sky', 'sun']);
    assert.equal(state.mergesLeft, 1);
    assert.deepEqual(
      state.history.map((h) => h.outcome),
      ['off', 'none']
    );
  });

  it('loses when merges run out', () => {
    const state = play(rainbow, [
      ['sun', 'water'],
      ['sun', 'sky'],
      ['sky', 'water'],
    ]);
    assert.equal(state.status, 'lost');
  });

  it('refuses repeats, missing words and finished games', () => {
    const once = play(rainbow, [['sun', 'water']]);
    assert.equal(applyMerge(rainbow, once, 'water', 'sun').ok, false);
    assert.equal(applyMerge(rainbow, once, 'sun', 'moon').ok, false);
    assert.equal(applyMerge(rainbow, once, 'sun', 'sun').ok, false);
    const won = play(rainbow, [
      ['sky', 'water'],
      ['sun', 'rain'],
    ]);
    assert.equal(applyMerge(rainbow, won, 'a', 'b').ok, false);
  });
});

describe('puzzle data', () => {
  for (const [i, puzzle] of puzzles.entries()) {
    it(`#${i + 1} ${puzzle.target} is playable`, () => {
      assert.deepEqual(checkPuzzle(puzzle), []);
    });
  }

  it('catches a broken puzzle', () => {
    const broken: Puzzle = { ...rainbow, depth: 3, mergeBudget: 1 };
    assert.equal(checkPuzzle(broken).length, 2);
  });
});

describe('puzzleFor', () => {
  it('starts at #1 on launch day and repeats the list', () => {
    assert.equal(puzzleFor('2026-12-03').number, 1);
    assert.equal(puzzleFor('2026-12-04').number, 2);
    assert.equal(
      puzzleFor('2026-12-03').puzzle,
      puzzleFor('2026-12-13').puzzle
    );
  });
});

describe('dayForPuzzleNumber', () => {
  it('maps puzzle numbers back to their day', () => {
    assert.equal(dayForPuzzleNumber(1), '2026-12-03');
    assert.equal(dayForPuzzleNumber(30), '2027-01-01');
    assert.equal(puzzleFor(dayForPuzzleNumber(7)).number, 7);
  });
});
