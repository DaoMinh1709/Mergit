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

// The puzzle's given words never leave the board, so each can be used again
// and again. A word made by merging is used up when it is merged.
export const nextPool = (
  puzzle: Puzzle,
  pool: string[],
  a: string,
  b: string,
  result: string
): string[] => [
  ...pool.filter((w) => puzzle.words.includes(w) || (w !== a && w !== b)),
  result,
];

// Only 🟩 merges change the board: the result joins it, and any made word
// that went into the merge leaves it. 🟨 and ⬜ merges leave the board as it
// is but still use up a merge.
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
      ? nextPool(puzzle, state.pool, a, b, result)
      : state.pool;
  const mergesLeft = state.mergesLeft - 1;
  const won = outcome === 'path' && result === puzzle.target;
  const history = [...state.history, record];
  // The game ends as soon as the merges left can no longer finish the chain:
  // spare merges are the player's mistakes, and they have run out.
  const linksToGo =
    puzzle.depth - history.filter((h) => h.outcome === 'path').length;

  return {
    ok: true,
    record,
    state: {
      pool,
      mergesLeft,
      history,
      status: won ? 'won' : mergesLeft < linksToGo ? 'lost' : 'playing',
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

  const given = new Set(puzzle.words);
  if (given.size !== puzzle.words.length) {
    problems.push('a given word is listed twice');
  }
  if (given.has(puzzle.target)) {
    problems.push('the target is one of the given words');
  }

  // Play each 🟩 merge once, as soon as both its words are on the board.
  // Every one must get played, and the made words must end as the target.
  const height = new Map<string, number>(puzzle.words.map((w) => [w, 0]));
  let pool = [...puzzle.words];
  const pathRecipes = puzzle.recipes.filter((r) => r.onPath);
  const played = new Set<Recipe>();
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const r of pathRecipes) {
      if (played.has(r) || r.a === r.b) continue;
      if (pool.includes(r.a) && pool.includes(r.b)) {
        pool = nextPool(puzzle, pool, r.a, r.b, r.result);
        height.set(
          r.result,
          Math.max(height.get(r.a) ?? 0, height.get(r.b) ?? 0) + 1
        );
        played.add(r);
        progressed = true;
      }
    }
  }
  const merges = played.size;

  const made = pool.filter((w) => !given.has(w));
  if (made.length !== 1 || made[0] !== puzzle.target) {
    problems.push(
      `path merges end in [${made.join(', ')}], not [${puzzle.target}]`
    );
  }
  if (merges !== pathRecipes.length) {
    problems.push(
      `${pathRecipes.length - merges} path merges can never be played`
    );
  }
  for (const w of puzzle.words) {
    if (!pathRecipes.some((r) => r.a === w || r.b === w)) {
      problems.push(`given word ${w} is never used on the path`);
    }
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
