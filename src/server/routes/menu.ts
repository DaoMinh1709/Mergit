import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createPost } from '../core/post';
import { currentDay } from '../core/progress';
import { puzzleFor } from '../core/puzzles';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});

// TESTING ONLY: lets a moderator jump to any puzzle number.
menu.post('/switch-day', async (c) => {
  const { number } = puzzleFor(await currentDay());
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'switchDay',
        form: {
          title: 'Merggit test: switch day',
          description:
            'Changes the puzzle for everyone in this subreddit until you switch back.',
          acceptLabel: 'Switch',
          fields: [
            {
              name: 'puzzle',
              label: 'Puzzle number',
              type: 'number',
              defaultValue: number,
              helpText: '0 goes back to the real date.',
            },
            {
              name: 'reset',
              label: 'Reset my progress on that puzzle',
              type: 'boolean',
              defaultValue: true,
            },
          ],
        },
      },
    },
    200
  );
});
