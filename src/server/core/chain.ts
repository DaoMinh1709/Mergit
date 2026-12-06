import type { Puzzle, Recipe } from './game';

export const path = (a: string, b: string, result: string): Recipe => ({
  a,
  b,
  result,
  onPath: true,
});

export const decoy = (a: string, b: string, result: string): Recipe => ({
  a,
  b,
  result,
  onPath: false,
});

// 6 path merges, plus room for 3 mistakes.
export const MERGE_BUDGET = 9;

// A puzzle whose path is one long chain: two given words make the first
// word, then each step merges the latest word with one of the given words.
// The given words stay on the board, so they can be used many times.
export const chain = (
  words: string[],
  first: [string, string, string],
  steps: [string, string][],
  decoys: [string, string, string][]
): Puzzle => {
  const recipes = [path(...first)];
  let latest = first[2];
  for (const [given, result] of steps) {
    recipes.push(path(latest, given, result));
    latest = result;
  }
  return {
    words,
    target: latest,
    depth: steps.length + 1,
    mergeBudget: MERGE_BUDGET,
    recipes: [...recipes, ...decoys.map((d) => decoy(...d))],
  };
};

// The chain's words in order, first made word to target.
export const chainWords = (puzzle: Puzzle): string[] => {
  const words: string[] = [];
  const known = new Set(puzzle.words);
  const pending = puzzle.recipes.filter((r) => r.onPath);
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const r of [...pending]) {
      if (known.has(r.a) && known.has(r.b)) {
        known.add(r.result);
        words.push(r.result);
        pending.splice(pending.indexOf(r), 1);
        progressed = true;
      }
    }
  }
  return words;
};
