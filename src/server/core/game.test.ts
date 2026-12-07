import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyMerge, checkPuzzle, newGame, type Puzzle } from './game.ts';
import { handmade } from './handmade.ts';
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
    assert.deepEqual(state.pool, ['water', 'sky', 'sun', 'rainbow']);
    assert.deepEqual(
      state.history.map((h) => h.outcome),
      ['path', 'path']
    );
  });

  it('keeps the given words and uses up made words', () => {
    const afterRain = play(rainbow, [['sky', 'water']]);
    assert.deepEqual(afterRain.pool, ['water', 'sky', 'sun', 'rain']);
    const afterRainbow = play(rainbow, [
      ['sky', 'water'],
      ['sun', 'rain'],
    ]);
    assert.ok(!afterRainbow.pool.includes('rain'));
  });

  it('lets a given word be used many times in a chain', () => {
    const chain: Puzzle = {
      words: ['small', 'water', 'big'],
      target: 'lake',
      depth: 3,
      mergeBudget: 3,
      recipes: [
        { a: 'small', b: 'water', result: 'drop', onPath: true },
        { a: 'drop', b: 'big', result: 'pond', onPath: true },
        { a: 'pond', b: 'big', result: 'lake', onPath: true },
      ],
    };
    assert.deepEqual(checkPuzzle(chain), []);
    const state = play(chain, [
      ['small', 'water'],
      ['drop', 'big'],
      ['pond', 'big'],
    ]);
    assert.equal(state.status, 'won');
    assert.deepEqual(state.pool, ['small', 'water', 'big', 'lake']);
  });

  it('keeps the board on a decoy, but uses a merge', () => {
    const state = play(rainbow, [['sun', 'water']]);
    assert.deepEqual(state.pool, ['water', 'sky', 'sun']);
    assert.equal(state.mergesLeft, 2);
    assert.equal(state.status, 'playing');
    assert.deepEqual(
      state.history.map((h) => h.outcome),
      ['off']
    );
  });

  it('loses as soon as the merges left cannot finish the chain', () => {
    const state = play(rainbow, [
      ['sun', 'water'],
      ['sun', 'sky'],
    ]);
    assert.equal(state.mergesLeft, 1);
    assert.equal(state.history.at(-1)?.outcome, 'none');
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

  it('has 30 hand-written days, all 5-word puzzles 6 merges deep', () => {
    assert.equal(handmade.length, 30);
    assert.ok(puzzles.length > 30);
    for (const puzzle of puzzles) {
      assert.equal(puzzle.words.length, 5, puzzle.target);
      assert.equal(puzzle.depth, 6, puzzle.target);
    }
  });

  it('catches a broken puzzle', () => {
    const broken: Puzzle = { ...rainbow, depth: 3, mergeBudget: 1 };
    assert.equal(checkPuzzle(broken).length, 2);
  });

  it('catches a given word that is never used', () => {
    const extra: Puzzle = { ...rainbow, words: [...rainbow.words, 'moon'] };
    assert.deepEqual(checkPuzzle(extra), [
      'given word moon is never used on the path',
    ]);
  });
});

describe('puzzleFor', () => {
  it('starts at #1 on launch day and repeats the list', () => {
    assert.equal(puzzleFor('2026-12-03').number, 1);
    assert.equal(puzzleFor('2026-12-04').number, 2);
    const later = new Date(
      Date.parse('2026-12-03') + puzzles.length * 86_400_000
    )
      .toISOString()
      .slice(0, 10);
    assert.equal(puzzleFor('2026-12-03').puzzle, puzzleFor(later).puzzle);
  });
});

describe('dayForPuzzleNumber', () => {
  it('maps puzzle numbers back to their day', () => {
    assert.equal(dayForPuzzleNumber(1), '2026-12-03');
    assert.equal(dayForPuzzleNumber(30), '2027-01-01');
    assert.equal(puzzleFor(dayForPuzzleNumber(7)).number, 7);
  });
});
