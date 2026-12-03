import { Hono } from 'hono';
import { context } from '@devvit/web/server';
import type {
  ErrorResponse,
  MergeRequest,
  MergeResponse,
  PuzzleView,
  TodayResponse,
} from '../../shared/api';
import { applyMerge, type Puzzle } from '../core/game';
import { currentDay, loadState, saveState } from '../core/progress';
import { puzzleFor } from '../core/puzzles';

const toView = (number: number, day: string, puzzle: Puzzle): PuzzleView => ({
  number,
  date: day,
  words: puzzle.words,
  target: puzzle.target,
  depth: puzzle.depth,
  mergeBudget: puzzle.mergeBudget,
});

const error = (message: string): ErrorResponse => ({ type: 'error', message });

export const api = new Hono();

api.get('/puzzle/today', async (c) => {
  const { userId } = context;
  if (!userId) return c.json(error('Log in to Reddit to play.'), 401);

  const day = await currentDay();
  const { number, puzzle } = puzzleFor(day);
  const state = await loadState(day, userId, puzzle);
  return c.json<TodayResponse>({
    type: 'today',
    puzzle: toView(number, day, puzzle),
    state,
  });
});

api.post('/merge', async (c) => {
  const { userId } = context;
  if (!userId) return c.json(error('Log in to Reddit to play.'), 401);

  const body = await c.req.json<Partial<MergeRequest>>();
  if (typeof body.a !== 'string' || typeof body.b !== 'string') {
    return c.json(error('Send two words to merge.'), 400);
  }

  const day = await currentDay();
  const { puzzle } = puzzleFor(day);
  const state = await loadState(day, userId, puzzle);
  const res = applyMerge(puzzle, state, body.a, body.b);
  if (!res.ok) return c.json(error(res.message), 400);

  await saveState(day, userId, res.state);
  return c.json<MergeResponse>({
    type: 'merge',
    record: res.record,
    state: res.state,
  });
});
