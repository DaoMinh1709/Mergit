import { Hono } from 'hono';
import { context, redis } from '@devvit/web/server';
import type {
  ErrorResponse,
  GameState,
  MergeRequest,
  MergeResponse,
  PuzzleView,
  TodayResponse,
} from '../../shared/api';
import { applyMerge, newGame, type Puzzle } from '../core/game';
import { dayKey, puzzleFor } from '../core/puzzles';

const PROGRESS_TTL_SECONDS = 60 * 60 * 24 * 30;

const progressKey = (day: string, userId: string) =>
  `progress:${day}:${userId}`;

const toView = (number: number, day: string, puzzle: Puzzle): PuzzleView => ({
  number,
  date: day,
  words: puzzle.words,
  target: puzzle.target,
  depth: puzzle.depth,
  mergeBudget: puzzle.mergeBudget,
});

const loadState = async (
  day: string,
  userId: string,
  puzzle: Puzzle
): Promise<GameState> => {
  const saved = await redis.get(progressKey(day, userId));
  if (!saved) return newGame(puzzle);
  const state: GameState = JSON.parse(saved);
  return state;
};

const saveState = async (day: string, userId: string, state: GameState) => {
  const key = progressKey(day, userId);
  await redis.set(key, JSON.stringify(state));
  await redis.expire(key, PROGRESS_TTL_SECONDS);
};

const error = (message: string): ErrorResponse => ({ type: 'error', message });

export const api = new Hono();

api.get('/puzzle/today', async (c) => {
  const { userId } = context;
  if (!userId) return c.json(error('Log in to Reddit to play.'), 401);

  const day = dayKey(new Date());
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

  const day = dayKey(new Date());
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
