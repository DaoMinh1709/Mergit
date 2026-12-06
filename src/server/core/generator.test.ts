import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { chain, chainWords } from './chain.ts';
import { checkPuzzle } from './game.ts';
import { generated } from './generated.ts';
import {
  audit,
  findChains,
  makeBook,
  reachablePairs,
  reject,
  withBookDecoys,
  type Triple,
} from './generator.ts';
import { book } from './puzzles.ts';
import { basicWords } from './recipeBook.ts';

const tiny: Triple[] = [
  ['water', 'sky', 'rain'],
  ['rain', 'sun', 'rainbow'],
  ['sun', 'water', 'steam'],
  ['rain', 'cold', 'snow'],
];

describe('makeBook', () => {
  it('lets the first list win a pair', () => {
    const b = makeBook([['a', 'b', 'first']], [['b', 'a', 'second']]);
    assert.equal(b.get('a+b'), 'first');
  });
});

describe('audit', () => {
  const rainbow = chain(
    ['water', 'sky', 'sun'],
    ['water', 'sky', 'rain'],
    [['sun', 'rainbow']],
    []
  );

  it('lists every pair a player can try', () => {
    // water, sky, sun; then + rain: 3 + 3 pairs
    assert.equal(reachablePairs(rainbow).length, 6);
  });

  it('finds sensible pairs the puzzle does not answer', () => {
    const { unanswered, ambiguous } = audit(rainbow, makeBook(tiny));
    assert.deepEqual(unanswered, [['water', 'sun', 'steam']]);
    assert.deepEqual(ambiguous, []);
  });

  it('flags a pair that makes a chain word the wrong way', () => {
    const b = makeBook(tiny, [['sky', 'sun', 'rainbow']]);
    assert.deepEqual(audit(rainbow, b).ambiguous, [['sky', 'sun', 'rainbow']]);
  });

  it('adds the unanswered pairs as decoys', () => {
    const fixed = withBookDecoys(rainbow, makeBook(tiny));
    assert.deepEqual(audit(fixed, makeBook(tiny)).unanswered, []);
    assert.deepEqual(checkPuzzle(fixed), []);
  });
});

describe('findChains', () => {
  it('finds a chain from basic words only', () => {
    const found = findChains(makeBook(tiny), {
      depth: 2,
      givens: 3,
      limit: 10,
      basic: new Set(['water', 'sky', 'sun', 'cold']),
    });
    const targets = found.map((c) => c.chain.join('>'));
    assert.ok(targets.includes('rain>rainbow'));
    assert.ok(targets.includes('rain>snow'));
    for (const c of found) assert.equal(c.words.length, 3);
  });
});

describe('generated puzzles', () => {
  for (const puzzle of generated) {
    it(`${puzzle.target} is playable, plain and unambiguous`, () => {
      assert.deepEqual(checkPuzzle(puzzle), []);
      for (const w of puzzle.words) assert.ok(basicWords.includes(w), w);
      assert.deepEqual(audit(puzzle, book).ambiguous, []);
      assert.equal(chainWords(puzzle).length, 6);
    });
  }

  it('do not copy a hand-written puzzle', () => {
    for (const puzzle of generated) {
      const c = {
        words: puzzle.words,
        first: ['', '', ''] satisfies Triple,
        steps: [],
        chain: chainWords(puzzle),
      };
      const others = generated.filter((p) => p !== puzzle);
      const reasons = reject(c, book, others).filter((r) =>
        r.startsWith('shares')
      );
      assert.deepEqual(reasons, [], puzzle.target);
    }
  });
});
