import { chain, chainWords, decoy } from './chain.ts';
import { pairKey, type Puzzle } from './game.ts';

// A merge rule as written in the recipe book: a + b = result.
export type Triple = [string, string, string];

// Every known merge, by pair. The first rule for a pair wins.
export type Book = Map<string, string>;

export const makeBook = (...lists: Triple[][]): Book => {
  const book: Book = new Map();
  for (const list of lists) {
    for (const [a, b, result] of list) {
      const key = pairKey(a, b);
      if (a !== b && !book.has(key)) book.set(key, result);
    }
  }
  return book;
};

export const triplesOf = (puzzle: Puzzle): Triple[] =>
  puzzle.recipes.map((r) => [r.a, r.b, r.result]);

// The pairs a player can try: at the start the board is the given words;
// after k links it is the given words plus the k-th chain word. Making the
// target ends the game, so it never merges.
export const reachablePairs = (puzzle: Puzzle): [string, string][] => {
  const boards = [
    puzzle.words,
    ...chainWords(puzzle)
      .slice(0, -1)
      .map((w) => [...puzzle.words, w]),
  ];
  const seen = new Set<string>();
  const pairs: [string, string][] = [];
  for (const board of boards) {
    for (let i = 0; i < board.length; i++) {
      for (let j = i + 1; j < board.length; j++) {
        const a = board[i] ?? '';
        const b = board[j] ?? '';
        const key = pairKey(a, b);
        if (!seen.has(key)) {
          seen.add(key);
          pairs.push([a, b]);
        }
      }
    }
  }
  return pairs;
};

export type Audit = {
  // Reachable pairs the book can answer but the puzzle does not: they would
  // show "nothing happens" for a merge that makes sense.
  unanswered: Triple[];
  // Reachable pairs whose book answer is a word of today's chain or a given
  // word, made the wrong way: confusing, so a generated puzzle may not have
  // any.
  ambiguous: Triple[];
};

// The check that every reachable pair has the outcome it should.
export const audit = (puzzle: Puzzle, book: Book): Audit => {
  const listed = new Set(puzzle.recipes.map((r) => pairKey(r.a, r.b)));
  const special = new Set([...puzzle.words, ...chainWords(puzzle)]);
  const unanswered: Triple[] = [];
  const ambiguous: Triple[] = [];
  for (const [a, b] of reachablePairs(puzzle)) {
    if (listed.has(pairKey(a, b))) continue;
    const result = book.get(pairKey(a, b));
    if (result === undefined) continue;
    if (special.has(result)) ambiguous.push([a, b, result]);
    else unanswered.push([a, b, result]);
  }
  return { unanswered, ambiguous };
};

// The puzzle with every sensible reachable merge from the book added as a
// decoy (🟨), so it never says "nothing happens" to one.
export const withBookDecoys = (puzzle: Puzzle, book: Book): Puzzle => {
  const { unanswered } = audit(puzzle, book);
  if (unanswered.length === 0) return puzzle;
  return {
    ...puzzle,
    recipes: [...puzzle.recipes, ...unanswered.map((t) => decoy(...t))],
  };
};

export type Candidate = {
  words: string[];
  first: Triple;
  steps: [string, string][];
  chain: string[];
};

export type SearchOptions = {
  depth: number;
  givens: number;
  // Stop after this many candidates.
  limit: number;
  // Words that may be given. Others can only be made.
  basic: Set<string>;
};

// Builds a candidate's puzzle, with its book decoys.
export const toPuzzle = (c: Candidate, book: Book): Puzzle =>
  withBookDecoys(chain(c.words, c.first, c.steps, []), book);

// Finds chains: two given words make the first word, and each later link is
// the latest word plus a given word. Exactly `givens` given words, all used.
export const findChains = (book: Book, options: SearchOptions): Candidate[] => {
  // What each word can merge with, and into what.
  const partners = new Map<string, [string, string][]>();
  const words = new Set<string>();
  for (const [key, result] of book) {
    const [a, b] = key.split('+');
    if (!a || !b) continue;
    words.add(a);
    words.add(b);
    partners.set(a, [...(partners.get(a) ?? []), [b, result]]);
    partners.set(b, [...(partners.get(b) ?? []), [a, result]]);
  }

  const found: Candidate[] = [];
  const steps: [string, string][] = [];
  const chainSoFar: string[] = [];

  const extend = (latest: string, given: string[], first: Triple) => {
    if (found.length >= options.limit) return;
    if (chainSoFar.length === options.depth) {
      if (given.length === options.givens) {
        found.push({
          words: [...given],
          first,
          steps: [...steps],
          chain: [...chainSoFar],
        });
      }
      return;
    }
    const linksLeft = options.depth - chainSoFar.length;
    for (const [other, result] of partners.get(latest) ?? []) {
      const isNew = !given.includes(other);
      if (isNew && !options.basic.has(other)) continue;
      const nextGiven = isNew ? [...given, other] : given;
      // Every given word must get used, so leave room for the rest.
      if (nextGiven.length > options.givens) continue;
      if (options.givens - nextGiven.length > linksLeft - 1) continue;
      // A chain never repeats a word or makes a given word.
      if (
        result === latest ||
        chainSoFar.includes(result) ||
        nextGiven.includes(result) ||
        chainSoFar.includes(other)
      ) {
        continue;
      }
      steps.push([other, result]);
      chainSoFar.push(result);
      extend(result, nextGiven, first);
      steps.pop();
      chainSoFar.pop();
    }
  };

  const sorted = [...words].sort();
  for (const a of sorted) {
    for (const [b, result] of partners.get(a) ?? []) {
      if (b < a || result === a || result === b) continue;
      if (!options.basic.has(a) || !options.basic.has(b)) continue;
      chainSoFar.push(result);
      extend(result, [a, b], [a, b, result]);
      chainSoFar.pop();
      if (found.length >= options.limit) return found;
    }
  }
  return found;
};

// Reasons to throw a candidate away, or an empty list to keep it.
export const reject = (
  c: Candidate,
  book: Book,
  existing: Puzzle[]
): string[] => {
  const reasons: string[] = [];
  const puzzle = toPuzzle(c, book);
  const { ambiguous } = audit(puzzle, book);
  if (ambiguous.length > 0) {
    reasons.push(
      `ambiguous: ${ambiguous.map(([a, b, r]) => `${a}+${b}=${r}`).join(', ')}`
    );
  }
  for (const p of existing) {
    if (p.target === puzzle.target) reasons.push(`target ${p.target} is taken`);
    const theirs = new Set(chainWords(p));
    const shared = c.chain.filter((w) => theirs.has(w)).length;
    if (shared > 3) reasons.push(`shares ${shared} links with ${p.target}`);
  }
  return reasons;
};
