// Written by `npm run gen:puzzles -- --write`. Check the chains read
// well before keeping them; edit the recipe book, not this file.
import type { Puzzle } from './game';
import { chain } from './chain.ts';

export const generated: Puzzle[] = [
  chain(
    ['egg', 'plant', 'time', 'wind', 'water'],
    ['egg', 'plant', 'caterpillar'],
    [
      ['time', 'cocoon'],
      ['time', 'butterfly'],
      ['wind', 'butterfly effect'],
      ['wind', 'hurricane'],
      ['water', 'flood'],
    ],
    []
  ),
  chain(
    ['animal', 'big', 'cold', 'time', 'love'],
    ['animal', 'big', 'elephant'],
    [
      ['cold', 'mammoth'],
      ['time', 'fossil'],
      ['time', 'coal'],
      ['time', 'diamond'],
      ['love', 'engagement ring'],
    ],
    []
  ),
  chain(
    ['water', 'wood', 'wind', 'human', 'gold'],
    ['water', 'wood', 'raft'],
    [
      ['wind', 'sailboat'],
      ['wood', 'ship'],
      ['human', 'sailor'],
      ['gold', 'pirate'],
      ['gold', 'treasure'],
    ],
    []
  ),
  chain(
    ['fire', 'water', 'metal', 'many', 'time'],
    ['fire', 'water', 'steam'],
    [
      ['metal', 'steam engine'],
      ['many', 'factory'],
      ['many', 'industry'],
      ['fire', 'pollution'],
      ['time', 'climate change'],
    ],
    []
  ),
  chain(
    ['earth', 'water', 'fire', 'many', 'big'],
    ['earth', 'water', 'mud'],
    [
      ['fire', 'brick'],
      ['many', 'wall'],
      ['big', 'castle'],
      ['many', 'kingdom'],
      ['big', 'empire'],
    ],
    []
  ),
  chain(
    ['plant', 'time', 'water', 'gold', 'human'],
    ['plant', 'time', 'bush'],
    [
      ['time', 'tree'],
      ['water', 'pulp'],
      ['water', 'paper'],
      ['gold', 'money'],
      ['human', 'job'],
    ],
    []
  ),
];
