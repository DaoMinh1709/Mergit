import { redis } from '@devvit/web/server';
import type { GameState } from '../../shared/api';
import { newGame, type Puzzle } from './game';
import { dayKey } from './puzzles';

const PROGRESS_TTL_SECONDS = 60 * 60 * 24 * 30;

// TESTING ONLY: when set, every player in this subreddit plays this day
// instead of the real date. Set it from the "switch day" mod menu item.
const TEST_DAY_KEY = 'testing:day';

export const currentDay = async (): Promise<string> =>
  (await redis.get(TEST_DAY_KEY)) ?? dayKey(new Date());

export const setTestDay = async (day: string | null): Promise<void> => {
  if (day === null) await redis.del(TEST_DAY_KEY);
  else await redis.set(TEST_DAY_KEY, day);
};

const progressKey = (day: string, userId: string) =>
  `progress:${day}:${userId}`;

export const loadState = async (
  day: string,
  userId: string,
  puzzle: Puzzle
): Promise<GameState> => {
  const saved = await redis.get(progressKey(day, userId));
  if (!saved) return newGame(puzzle);
  const state: GameState = JSON.parse(saved);
  return state;
};

export const saveState = async (
  day: string,
  userId: string,
  state: GameState
): Promise<void> => {
  const key = progressKey(day, userId);
  await redis.set(key, JSON.stringify(state));
  await redis.expire(key, PROGRESS_TTL_SECONDS);
};

export const resetState = async (
  day: string,
  userId: string
): Promise<void> => {
  await redis.del(progressKey(day, userId));
};
