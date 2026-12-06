// Puzzle generator. Run with `npm run gen:puzzles` (add `-- --write` to save).
//
// Finds 6-link chains with 5 given words in the recipe book, throws away any
// that are ambiguous or too close to a puzzle we already have, and prints
// the rest. With --write it saves the chosen ones to core/generated.ts,
// where they join the daily rotation after the hand-written puzzles.
import { writeFileSync } from 'node:fs';
import { chainWords } from '../core/chain.ts';
import { checkPuzzle } from '../core/game.ts';
import {
  findChains,
  makeBook,
  reject,
  toPuzzle,
  triplesOf,
  type Candidate,
} from '../core/generator.ts';
import { handmade } from '../core/handmade.ts';
import { basicWords, chainRecipes, commonSense } from '../core/recipeBook.ts';

const args = process.argv.slice(2);
const write = args.includes('--write');
const countArg = args.find((a) => a.startsWith('--count='));
const count = countArg ? Number(countArg.slice('--count='.length)) : 20;

const book = makeBook(...handmade.map(triplesOf), chainRecipes, commonSense);

const all = findChains(book, {
  depth: 6,
  givens: 5,
  limit: 500_000,
  basic: new Set(basicWords),
});

// Score: more decoys means more to think about; a chain that keeps to fresh
// words (not other puzzles' links) is more interesting.
const used = new Set(handmade.flatMap(chainWords));
const decoyCount = (c: Candidate) =>
  toPuzzle(c, book).recipes.filter((r) => !r.onPath).length;
const score = (c: Candidate) => {
  const decoys = decoyCount(c);
  const fresh = c.chain.filter((w) => !used.has(w)).length;
  // Among equals, plainer given words (earlier in basicWords) win.
  const plain = c.words.reduce((n, w) => n + basicWords.indexOf(w), 0) / 1000;
  return fresh * 3 + Math.min(decoys, 8) - plain;
};

const chosen: Candidate[] = [];
const existing = [...handmade];
for (const c of [...all].sort((x, y) => score(y) - score(x))) {
  if (chosen.length >= count) break;
  if (reject(c, book, existing).length > 0) continue;
  const puzzle = toPuzzle(c, book);
  if (checkPuzzle(puzzle).length > 0) continue;
  chosen.push(c);
  existing.push(puzzle);
}

console.log(
  `Recipe book: ${book.size} merges. Chains found: ${all.length}. Chosen: ${chosen.length}.\n`
);
for (const c of chosen) {
  const decoys = decoyCount(c);
  console.log(`${c.chain.at(-1)?.toUpperCase()}  (${decoys} decoys)`);
  console.log(`  given: ${c.words.join(', ')}`);
  console.log(`  ${c.first[0]} + ${c.first[1]} = ${c.chain.join(' > ')}\n`);
}

if (write) {
  const q = (s: string) => `'${s.replace(/'/g, "\\'")}'`;
  const entries = chosen.map(
    (c) => `  chain(
    [${c.words.map(q).join(', ')}],
    [${c.first.map(q).join(', ')}],
    [
${c.steps.map(([g, r]) => `      [${q(g)}, ${q(r)}],`).join('\n')}
    ],
    []
  ),`
  );
  const file = `// Written by \`npm run gen:puzzles -- --write\`. Check the chains read
// well before keeping them; edit the recipe book, not this file.
import type { Puzzle } from './game';
import { chain } from './chain.ts';

export const generated: Puzzle[] = [
${entries.join('\n')}
];
`;
  const out = new URL('../core/generated.ts', import.meta.url);
  writeFileSync(out, file);
  console.log(`Saved ${chosen.length} puzzles to src/server/core/generated.ts`);
}
