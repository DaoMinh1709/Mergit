import { Hono } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import type {
  DayStats,
  ErrorResponse,
  GameState,
  JoinResponse,
  MergeRequest,
  MergeResponse,
  PlayerStats,
  PuzzleRating,
  PuzzleView,
  RateRequest,
  RateResponse,
  ShareResponse,
  SummaryResponse,
  TodayResponse,
} from '../../shared/api';
import { shareLines } from '../../shared/share';
import { applyMerge, newGame, type Puzzle } from '../core/game';
import { currentDay } from '../core/progress';
import { puzzleFor } from '../core/puzzles';
import { parseStats, recordFinish, toPlayerStats } from '../core/stats';

const DAY_TTL_SECONDS = 60 * 60 * 24 * 30;

const progressKey = (day: string, userId: string) =>
  `progress:${day}:${userId}`;
const statsKey = (userId: string) => `stats:${userId}`;
const dayStatsKey = (day: string) => `daystats:${day}`;
const sharedKey = (day: string, userId: string) => `shared:${day}:${userId}`;
const ratingsKey = (day: string) => `ratings:${day}`;
const myRatingKey = (day: string, userId: string) => `rating:${day}:${userId}`;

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
  userId: string
): Promise<GameState | null> => {
  const saved = await redis.get(progressKey(day, userId));
  if (!saved) return null;
  const state: GameState = JSON.parse(saved);
  return state;
};

const saveState = async (day: string, userId: string, state: GameState) => {
  const key = progressKey(day, userId);
  await redis.set(key, JSON.stringify(state));
  await redis.expire(key, DAY_TTL_SECONDS);
};

const loadStats = async (userId: string) =>
  parseStats(await redis.get(statsKey(userId)));

const loadDayStats = async (day: string): Promise<DayStats> => {
  const counts = await redis.hGetAll(dayStatsKey(day));
  return {
    played: Number(counts.played ?? 0),
    won: Number(counts.won ?? 0),
  };
};

const loadRating = async (
  day: string,
  userId: string
): Promise<PuzzleRating> => {
  const [totals, mine] = await Promise.all([
    redis.hGetAll(ratingsKey(day)),
    redis.get(myRatingKey(day, userId)),
  ]);
  const count = Number(totals.count ?? 0);
  const sum = Number(totals.sum ?? 0);
  return {
    mine: mine ? Number(mine) : null,
    average: count > 0 ? Math.round((sum / count) * 10) / 10 : null,
    count,
  };
};

// Counts a game that has just ended, for the player and for the day.
const recordGameOver = async (
  day: string,
  userId: string,
  won: boolean
): Promise<PlayerStats> => {
  const before = await loadStats(userId);
  const after = recordFinish(before, day, won);
  if (after !== before) {
    await redis.set(statsKey(userId), JSON.stringify(after));
    const key = dayStatsKey(day);
    await redis.hIncrBy(key, 'played', 1);
    if (won) await redis.hIncrBy(key, 'won', 1);
    await redis.expire(key, DAY_TTL_SECONDS);
  }
  return toPlayerStats(after, day);
};

const error = (message: string): ErrorResponse => ({ type: 'error', message });

export const api = new Hono();

api.get('/summary', async (c) => {
  const { userId } = context;
  const day = await currentDay();
  const { number } = puzzleFor(day);
  const today = await loadDayStats(day);
  if (!userId) {
    return c.json<SummaryResponse>({
      type: 'summary',
      number,
      date: day,
      status: 'new',
      stats: null,
      today,
    });
  }
  const [state, stats] = await Promise.all([
    loadState(day, userId),
    loadStats(userId),
  ]);
  return c.json<SummaryResponse>({
    type: 'summary',
    number,
    date: day,
    status: state && state.history.length > 0 ? state.status : 'new',
    stats: toPlayerStats(stats, day),
    today,
  });
});

api.get('/puzzle/today', async (c) => {
  const { userId } = context;
  if (!userId) return c.json(error('Log in to Reddit to play.'), 401);

  const day = await currentDay();
  const { number, puzzle } = puzzleFor(day);
  const [state, stats, today, shared, rating] = await Promise.all([
    loadState(day, userId),
    loadStats(userId),
    loadDayStats(day),
    redis.get(sharedKey(day, userId)),
    loadRating(day, userId),
  ]);
  return c.json<TodayResponse>({
    type: 'today',
    puzzle: toView(number, day, puzzle),
    state: state ?? newGame(puzzle),
    stats: toPlayerStats(stats, day),
    today,
    shared: Boolean(shared),
    rating,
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
  const state = (await loadState(day, userId)) ?? newGame(puzzle);
  const res = applyMerge(puzzle, state, body.a, body.b);
  if (!res.ok) return c.json(error(res.message), 400);

  await saveState(day, userId, res.state);
  const stats =
    res.state.status === 'playing'
      ? toPlayerStats(await loadStats(userId), day)
      : await recordGameOver(day, userId, res.state.status === 'won');
  return c.json<MergeResponse>({
    type: 'merge',
    record: res.record,
    state: res.state,
    stats,
    today: await loadDayStats(day),
  });
});

api.post('/share', async (c) => {
  const { userId, postId } = context;
  if (!userId) return c.json(error('Log in to Reddit to share.'), 401);
  if (!postId) return c.json(error('Open the puzzle in a post to share.'), 400);

  const day = await currentDay();
  const { number, puzzle } = puzzleFor(day);
  const state = await loadState(day, userId);
  if (!state || state.status === 'playing') {
    return c.json(error('Finish the puzzle first.'), 400);
  }
  // One comment per player per day, even if the button is pressed twice.
  const key = sharedKey(day, userId);
  const claimed = await redis.set(key, '1', { nx: true });
  if (!claimed) return c.json(error('You already shared today.'), 409);
  await redis.expire(key, DAY_TTL_SECONDS);

  try {
    const [title, squares] = shareLines(
      { number, mergeBudget: puzzle.mergeBudget },
      state
    );
    // The comment is built here from saved progress, never from the client.
    const comment = await reddit.submitComment({
      id: postId,
      text: `${title}\n\n${squares}`,
      runAs: 'USER',
    });
    // Reddit posts as the app when it can't act for the player, so the
    // comment would show no sign of who played. Credit the player then.
    const username = await reddit.getCurrentUsername();
    if (username && comment.authorName !== username) {
      console.log(
        `Result comment ${comment.id} posted as u/${comment.authorName}, not u/${username}`
      );
      try {
        await comment.edit({
          text: `u/${username}'s result\n\n${title}\n\n${squares}`,
        });
      } catch (err) {
        // The comment is up either way; posting again would duplicate it.
        console.error('Failed to credit the player in the comment', err);
      }
    }
    return c.json<ShareResponse>({ type: 'share', url: comment.url });
  } catch (err) {
    await redis.del(key);
    console.error('Failed to post result comment', err);
    return c.json(error("Couldn't post your comment. Try again."), 500);
  }
});

api.post('/rate', async (c) => {
  const { userId } = context;
  if (!userId) return c.json(error('Log in to Reddit to rate.'), 401);

  const body = await c.req.json<Partial<RateRequest>>();
  const stars = body.stars;
  if (
    typeof stars !== 'number' ||
    !Number.isInteger(stars) ||
    stars < 1 ||
    stars > 5
  ) {
    return c.json(error('Rate from 1 to 5 stars.'), 400);
  }

  const day = await currentDay();
  const state = await loadState(day, userId);
  if (!state || state.status === 'playing') {
    return c.json(error('Finish the puzzle first.'), 400);
  }

  // Swap in the new stars, so a changed mind does not count twice.
  const mineKey = myRatingKey(day, userId);
  const before = await redis.get(mineKey);
  await redis.set(mineKey, String(stars));
  await redis.expire(mineKey, DAY_TTL_SECONDS);
  const totals = ratingsKey(day);
  if (before) {
    await redis.hIncrBy(totals, 'sum', stars - Number(before));
  } else {
    await redis.hIncrBy(totals, 'sum', stars);
    await redis.hIncrBy(totals, 'count', 1);
  }
  await redis.expire(totals, DAY_TTL_SECONDS);

  return c.json<RateResponse>({
    type: 'rate',
    rating: await loadRating(day, userId),
  });
});

api.post('/join', async (c) => {
  if (!context.userId) return c.json(error('Log in to Reddit to join.'), 401);
  try {
    await reddit.subscribeToCurrentSubreddit();
    return c.json<JoinResponse>({ type: 'join' });
  } catch (err) {
    console.error('Failed to subscribe', err);
    return c.json(error("Couldn't join right now."), 500);
  }
});
