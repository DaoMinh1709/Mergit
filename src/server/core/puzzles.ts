import type { Puzzle, Recipe } from './game';

const path = (a: string, b: string, result: string): Recipe => ({
  a,
  b,
  result,
  onPath: true,
});

const decoy = (a: string, b: string, result: string): Recipe => ({
  a,
  b,
  result,
  onPath: false,
});

// Day 1 hand-written puzzles, easiest first. Puzzle #1 is LAUNCH_DATE.
export const puzzles: Puzzle[] = [
  {
    words: ['water', 'sky', 'sun'],
    target: 'rainbow',
    depth: 2,
    mergeBudget: 4,
    recipes: [
      path('water', 'sky', 'rain'),
      path('rain', 'sun', 'rainbow'),
      decoy('sun', 'water', 'steam'),
      decoy('sun', 'sky', 'day'),
    ],
  },
  {
    words: ['bean', 'fire', 'water'],
    target: 'coffee',
    depth: 2,
    mergeBudget: 4,
    recipes: [
      path('bean', 'fire', 'roast'),
      path('roast', 'water', 'coffee'),
      decoy('fire', 'water', 'steam'),
      decoy('bean', 'water', 'sprout'),
    ],
  },
  {
    words: ['fire', 'earth', 'mountain'],
    target: 'volcano',
    depth: 2,
    mergeBudget: 4,
    recipes: [
      path('fire', 'earth', 'lava'),
      path('lava', 'mountain', 'volcano'),
      decoy('earth', 'mountain', 'hill'),
    ],
  },
  {
    words: ['poison', 'knife', 'fish'],
    target: 'shark',
    depth: 2,
    mergeBudget: 4,
    recipes: [
      path('poison', 'knife', 'deadly'),
      path('deadly', 'fish', 'shark'),
      decoy('fish', 'knife', 'sushi'),
      decoy('fish', 'poison', 'pufferfish'),
    ],
  },
  {
    words: ['water', 'cold', 'mountain'],
    target: 'iceberg',
    depth: 2,
    mergeBudget: 4,
    recipes: [
      path('water', 'cold', 'ice'),
      path('ice', 'mountain', 'iceberg'),
      decoy('cold', 'mountain', 'snow'),
    ],
  },
  {
    words: ['wheat', 'mill', 'oven'],
    target: 'bread',
    depth: 2,
    mergeBudget: 4,
    recipes: [
      path('wheat', 'mill', 'flour'),
      path('flour', 'oven', 'bread'),
      decoy('wheat', 'oven', 'toast'),
    ],
  },
  {
    words: ['lizard', 'giant', 'fire'],
    target: 'dragon',
    depth: 2,
    mergeBudget: 4,
    recipes: [
      path('lizard', 'giant', 'dinosaur'),
      path('dinosaur', 'fire', 'dragon'),
      decoy('lizard', 'fire', 'salamander'),
    ],
  },
  {
    words: ['stone', 'wall', 'king', 'queen'],
    target: 'castle',
    depth: 2,
    mergeBudget: 5,
    recipes: [
      path('stone', 'wall', 'fortress'),
      path('king', 'queen', 'royalty'),
      path('fortress', 'royalty', 'castle'),
      decoy('stone', 'king', 'statue'),
    ],
  },
  {
    words: ['seed', 'soil', 'time', 'many'],
    target: 'forest',
    depth: 3,
    mergeBudget: 5,
    recipes: [
      path('seed', 'soil', 'plant'),
      path('plant', 'time', 'tree'),
      path('tree', 'many', 'forest'),
      decoy('plant', 'many', 'garden'),
    ],
  },
  {
    words: ['sand', 'fire', 'curve', 'night', 'light'],
    target: 'telescope',
    depth: 3,
    mergeBudget: 6,
    recipes: [
      path('sand', 'fire', 'glass'),
      path('glass', 'curve', 'lens'),
      path('night', 'light', 'star'),
      path('lens', 'star', 'telescope'),
      decoy('fire', 'night', 'campfire'),
      decoy('glass', 'light', 'window'),
    ],
  },
];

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
