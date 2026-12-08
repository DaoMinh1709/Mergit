import { reddit } from '@devvit/web/server';
import { dayKey, puzzleNumberFor } from './puzzles';

export const postTitle = (day: string): string => {
  const date = new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return `Merggit #${puzzleNumberFor(day)} · ${date}: merge words to make the target`;
};

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: postTitle(dayKey(new Date())),
  });
};
