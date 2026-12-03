import type { GameState, MergeRecord, Outcome } from '../../shared/api';

// One merge rule. Only merges that produce something are listed:
// any pair not in the list is "no reaction" (⬜).
export type Recipe = {
  a: string;
  b: string;
  result: string;
  // true: a step on the way to the target (🟩). false: a decoy (🟨).
  onPath: boolean;
};

export type Puzzle = {
  words: string[];
  target: string;
  // Height of the merge tree: given words are 0, each merge adds 1.
  depth: number;
  mergeBudget: number;
  recipes: Recipe[];
};

export type MergeResult =
  | { ok: true; record: MergeRecord; state: GameState }
  | { ok: false; message: string };

export const pairKey = (a: string, b: string): string =>
  [a.toLowerCase(), b.toLowerCase()].sort().join('+');

export const lookup = (
  puzzle: Puzzle,
  a: string,
  b: string
): { result: string | null; outcome: Outcome } => {
  const key = pairKey(a, b);
  const recipe = puzzle.recipes.find((r) => pairKey(r.a, r.b) === key);
  if (!recipe) return { result: null, outcome: 'none' };
  return { result: recipe.result, outcome: recipe.onPath ? 'path' : 'off' };
};

export const newGame = (puzzle: Puzzle): GameState => ({
  pool: [...puzzle.words],
  mergesLeft: puzzle.mergeBudget,
  history: [],
  status: 'playing',
});

// Only 🟩 merges change the board: the two words become their result.
// 🟨 and ⬜ merges leave the board as it is but still use up a merge.
export const applyMerge = (
  puzzle: Puzzle,
  state: GameState,
  a: string,
  b: string
): MergeResult => {
  if (state.status !== 'playing') {
    return { ok: false, message: 'This game is already over.' };
  }
  if (a === b) {
    return { ok: false, message: 'Pick two different words.' };
  }
  if (!state.pool.includes(a) || !state.pool.includes(b)) {
    return { ok: false, message: 'Those words are not on the board.' };
  }
  const key = pairKey(a, b);
  if (state.history.some((h) => pairKey(h.a, h.b) === key)) {
    return { ok: false, message: 'You already tried that pair.' };
  }

  const { result, outcome } = lookup(puzzle, a, b);
  const record: MergeRecord = { a, b, result, outcome };

  const pool =
    outcome === 'path' && result !== null
      ? [...state.pool.filter((w) => w !== a && w !== b), result]
      : state.pool;
  const mergesLeft = state.mergesLeft - 1;
  const won = outcome === 'path' && result === puzzle.target;

  return {
    ok: true,
    record,
    state: {
      pool,
      mergesLeft,
      history: [...state.history, record],
      status: won ? 'won' : mergesLeft <= 0 ? 'lost' : 'playing',
    },
  };
};

// Problems with a puzzle's data, or an empty list if it is playable.
export const checkPuzzle = (puzzle: Puzzle): string[] => {
  const problems: string[] = [];
  const keys = new Set<string>();
  for (const r of puzzle.recipes) {
    const key = pairKey(r.a, r.b);
    if (keys.has(key)) problems.push(`duplicate recipe for ${key}`);
    keys.add(key);
  }

  // Play the 🟩 merges until none applies; they must end in the target.
  const height = new Map<string, number>(puzzle.words.map((w) => [w, 0]));
  let pool = [...puzzle.words];
  const pathRecipes = puzzle.recipes.filter((r) => r.onPath);
  let merges = 0;
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const r of pathRecipes) {
      if (pool.includes(r.a) && pool.includes(r.b) && r.a !== r.b) {
        pool = [...pool.filter((w) => w !== r.a && w !== r.b), r.result];
        height.set(
          r.result,
          Math.max(height.get(r.a) ?? 0, height.get(r.b) ?? 0) + 1
        );
        merges += 1;
        progressed = true;
      }
    }
  }

  if (pool.length !== 1 || pool[0] !== puzzle.target) {
    problems.push(
      `path merges end in [${pool.join(', ')}], not [${puzzle.target}]`
    );
  }
  if (merges !== puzzle.words.length - 1) {
    problems.push(`${merges} path merges, expected ${puzzle.words.length - 1}`);
  }
  if (merges > puzzle.mergeBudget) {
    problems.push(`needs ${merges} merges, budget is ${puzzle.mergeBudget}`);
  }
  const targetHeight = height.get(puzzle.target);
  if (targetHeight !== puzzle.depth) {
    problems.push(
      `depth is ${targetHeight ?? '?'}, puzzle says ${puzzle.depth}`
    );
  }

  // A decoy is only reachable if both its words can be on the board.
  for (const r of puzzle.recipes.filter((x) => !x.onPath)) {
    if (!height.has(r.a) || !height.has(r.b)) {
      problems.push(`decoy ${pairKey(r.a, r.b)} can never be played`);
    }
  }
  return problems;
};
