import { Hono } from 'hono';
import type { TaskRequest, TaskResponse } from '@devvit/web/server';
import { redis } from '@devvit/web/server';
import { createPost } from '../core/post';
import { dayKey } from '../core/puzzles';

export const scheduler = new Hono();

// Runs at midnight UTC, when the new puzzle starts: one post per day.
scheduler.post('/daily-post', async (c) => {
  const task = await c.req.json<TaskRequest>();
  const day = dayKey(new Date());
  const key = `dailypost:${day}`;
  const claimed = await redis.set(key, 'pending', { nx: true });
  if (!claimed) {
    console.log(`Daily post for ${day} already exists (${task.name})`);
    return c.json<TaskResponse>({}, 200);
  }
  try {
    const post = await createPost();
    await redis.set(key, post.id);
    await redis.expire(key, 60 * 60 * 24 * 7);
    console.log(`Daily post for ${day}: ${post.id}`);
  } catch (err) {
    await redis.del(key);
    console.error(`Failed to create daily post for ${day}`, err);
  }
  return c.json<TaskResponse>({}, 200);
});
