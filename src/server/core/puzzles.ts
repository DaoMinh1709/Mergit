import type { Puzzle } from './game';
import { generated } from './generated.ts';
import { makeBook, triplesOf, withBookDecoys } from './generator.ts';
import { handmade } from './handmade.ts';
import { chainRecipes, commonSense } from './recipeBook.ts';

// Every merge we know: the puzzles' own, then the recipe book.
export const book = makeBook(
  ...handmade.map(triplesOf),
  ...generated.map(triplesOf),
  chainRecipes,
  commonSense
);

// The daily rotation: hand-written puzzles first, then generated ones. Each
// gets the book's sensible merges as decoys, so a pair that obviously makes
// something never shows "nothing happens".
export const puzzles: Puzzle[] = [...handmade, ...generated].map((p) =>
  withBookDecoys(p, book)
);

export const LAUNCH_DATE = '2026-12-03';

// Puzzles change at midnight UTC.
export const dayKey = (now: Date): string => now.toISOString().slice(0, 10);

export const puzzleNumberFor = (day: string): number =>
  Math.floor((Date.parse(day) - Date.parse(LAUNCH_DATE)) / 86_400_000) + 1;

// Until there are more puzzles than days, the list repeats.
export const puzzleFor = (day: string): { number: number; puzzle: Puzzle } => {
  const number = puzzleNumberFor(day);
  const count = puzzles.length;
  const index = (((number - 1) % count) + count) % count;
  const puzzle = puzzles[index];
  if (!puzzle) throw new Error(`No puzzle at index ${index}`);
  return { number, puzzle };
};

// The day on which puzzle #number is played.
export const dayForPuzzleNumber = (number: number): string =>
  dayKey(new Date(Date.parse(LAUNCH_DATE) + (number - 1) * 86_400_000));
