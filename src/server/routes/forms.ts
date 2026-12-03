import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { resetState, setTestDay } from '../core/progress';
import { dayForPuzzleNumber, dayKey, puzzleFor } from '../core/puzzles';

type SwitchDayValues = {
  puzzle?: number;
  reset?: boolean;
};

export const forms = new Hono();

// TESTING ONLY: see the "switch day" menu item.
forms.post('/switch-day', async (c) => {
  const { puzzle, reset } = await c.req.json<SwitchDayValues>();
  const wanted = typeof puzzle === 'number' ? Math.floor(puzzle) : 0;

  const day = wanted >= 1 ? dayForPuzzleNumber(wanted) : dayKey(new Date());
  await setTestDay(wanted >= 1 ? day : null);
  if (reset && context.userId) await resetState(day, context.userId);

  const { number } = puzzleFor(day);
  const which = wanted >= 1 ? 'Test day' : 'Back to the real date';
  return c.json<UiResponse>(
    {
      showToast: `${which}: Merggit #${number} (${day})${
        reset ? ', your progress reset' : ''
      }. Reopen the post to see it.`,
    },
    200
  );
});
