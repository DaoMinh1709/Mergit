import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  emptyStats,
  parseStats,
  previousDay,
  recordFinish,
  toPlayerStats,
} from './stats.ts';
import type { MergeRecord } from '../../shared/api.ts';
import { shareLines } from '../../shared/share.ts';

describe('previousDay', () => {
  it('crosses month and year ends', () => {
    assert.equal(previousDay('2026-12-05'), '2026-12-04');
    assert.equal(previousDay('2027-01-01'), '2026-12-31');
    assert.equal(previousDay('2028-03-01'), '2028-02-29');
  });
});

describe('recordFinish', () => {
  it('builds a streak over days won in a row', () => {
    let s = emptyStats();
    s = recordFinish(s, '2026-12-03', true);
    s = recordFinish(s, '2026-12-04', true);
    s = recordFinish(s, '2026-12-05', true);
    assert.deepEqual(toPlayerStats(s, '2026-12-05'), {
      played: 3,
      won: 3,
      streak: 3,
      maxStreak: 3,
    });
  });

  it('resets the streak on a loss and keeps the best', () => {
    let s = emptyStats();
    s = recordFinish(s, '2026-12-03', true);
    s = recordFinish(s, '2026-12-04', true);
    s = recordFinish(s, '2026-12-05', false);
    assert.equal(s.streak, 0);
    assert.equal(s.maxStreak, 2);
    s = recordFinish(s, '2026-12-06', true);
    assert.equal(s.streak, 1);
  });

  it('restarts the streak after a skipped day', () => {
    let s = emptyStats();
    s = recordFinish(s, '2026-12-03', true);
    s = recordFinish(s, '2026-12-05', true);
    assert.equal(s.streak, 1);
    assert.equal(s.maxStreak, 1);
  });

  it('counts each day once', () => {
    let s = recordFinish(emptyStats(), '2026-12-03', true);
    const again = recordFinish(s, '2026-12-03', false);
    assert.equal(again, s);
    s = again;
    assert.equal(s.played, 1);
  });
});

describe('toPlayerStats', () => {
  it('shows a streak until a day is missed', () => {
    const s = recordFinish(emptyStats(), '2026-12-03', true);
    assert.equal(toPlayerStats(s, '2026-12-03').streak, 1);
    assert.equal(toPlayerStats(s, '2026-12-04').streak, 1);
    assert.equal(toPlayerStats(s, '2026-12-05').streak, 0);
  });
});

describe('parseStats', () => {
  it('survives missing and broken data', () => {
    assert.deepEqual(parseStats(undefined), emptyStats());
    assert.deepEqual(parseStats('not json'), emptyStats());
    assert.equal(parseStats('{"played":4}').played, 4);
  });
});

describe('shareLines', () => {
  it('scores a win by merges used and a loss as X', () => {
    const history: MergeRecord[] = [
      { a: 'a', b: 'b', result: 'c', outcome: 'path' },
      { a: 'a', b: 'c', result: null, outcome: 'none' },
    ];
    const puzzle = { number: 3, mergeBudget: 9 };
    assert.deepEqual(
      shareLines(puzzle, { pool: [], mergesLeft: 7, history, status: 'won' }),
      ['Merggit #3 2/9', '🟩⬜']
    );
    assert.equal(
      shareLines(puzzle, {
        pool: [],
        mergesLeft: 0,
        history,
        status: 'lost',
      })[0],
      'Merggit #3 X/9'
    );
  });
});
