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

// 6 path merges, plus room for 3 mistakes.
const MERGE_BUDGET = 9;

// A puzzle whose path is one long chain: two given words make the first
// word, then each step merges the latest word with one of the given words.
// The given words stay on the board, so they can be used many times.
const chain = (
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

// 30 days of puzzles: 5 given words, 6 merges deep. Puzzle #1 is LAUNCH_DATE.
export const puzzles: Puzzle[] = [
  chain(
    ['water', 'sun', 'sky', 'wind', 'cold'],
    ['water', 'sun', 'vapor'],
    [
      ['sky', 'cloud'],
      ['wind', 'storm'],
      ['cold', 'hail'],
      ['sun', 'rain'],
      ['sun', 'rainbow'],
    ],
    [
      ['water', 'cold', 'ice'],
      ['sky', 'sun', 'daylight'],
      ['cloud', 'water', 'drizzle'],
    ]
  ),
  chain(
    ['seed', 'water', 'sun', 'time', 'fire'],
    ['seed', 'water', 'sprout'],
    [
      ['sun', 'plant'],
      ['time', 'bush'],
      ['time', 'tree'],
      ['seed', 'forest'],
      ['fire', 'wildfire'],
    ],
    [
      ['water', 'fire', 'steam'],
      ['tree', 'fire', 'campfire'],
      ['plant', 'water', 'flower'],
    ]
  ),
  chain(
    ['water', 'life', 'land', 'time', 'tree'],
    ['water', 'life', 'fish'],
    [
      ['land', 'frog'],
      ['time', 'lizard'],
      ['time', 'mammal'],
      ['tree', 'monkey'],
      ['time', 'human'],
    ],
    [
      ['land', 'water', 'island'],
      ['fish', 'water', 'shark'],
      ['lizard', 'land', 'snake'],
    ]
  ),
  chain(
    ['horse', 'wheel', 'engine', 'sky', 'fire'],
    ['horse', 'wheel', 'chariot'],
    [
      ['engine', 'car'],
      ['sky', 'plane'],
      ['engine', 'jet'],
      ['fire', 'rocket'],
      ['sky', 'spaceship'],
    ],
    [
      ['horse', 'engine', 'horsepower'],
      ['car', 'fire', 'hot rod'],
      ['sky', 'fire', 'sunset'],
    ]
  ),
  chain(
    ['wood', 'string', 'sound', 'human', 'electricity'],
    ['wood', 'string', 'harp'],
    [
      ['sound', 'music'],
      ['human', 'song'],
      ['human', 'singer'],
      ['human', 'band'],
      ['electricity', 'rock band'],
    ],
    [
      ['wood', 'sound', 'drum'],
      ['song', 'electricity', 'radio'],
      ['band', 'string', 'guitar'],
    ]
  ),
  chain(
    ['pen', 'paper', 'time', 'sound', 'light'],
    ['pen', 'paper', 'drawing'],
    [
      ['paper', 'comic'],
      ['time', 'animation'],
      ['sound', 'cartoon'],
      ['light', 'film'],
      ['sound', 'movie'],
    ],
    [
      ['paper', 'light', 'lamp'],
      ['pen', 'time', 'diary'],
      ['comic', 'light', 'superhero'],
    ]
  ),
  chain(
    ['stone', 'water', 'small', 'big', 'time'],
    ['stone', 'water', 'spring'],
    [
      ['small', 'creek'],
      ['big', 'river'],
      ['stone', 'waterfall'],
      ['time', 'gorge'],
      ['time', 'canyon'],
    ],
    [
      ['stone', 'small', 'pebble'],
      ['stone', 'big', 'boulder'],
      ['river', 'water', 'flood'],
    ]
  ),
  chain(
    ['egg', 'time', 'ancient', 'sky', 'big'],
    ['egg', 'time', 'chick'],
    [
      ['time', 'chicken'],
      ['ancient', 'dinosaur'],
      ['sky', 'pterodactyl'],
      ['big', 'dragon'],
      ['ancient', 'legend'],
    ],
    [
      ['egg', 'sky', 'bird'],
      ['dinosaur', 'big', 't-rex'],
      ['dinosaur', 'time', 'fossil'],
    ]
  ),
  chain(
    ['flour', 'milk', 'sugar', 'fire', 'love'],
    ['flour', 'milk', 'batter'],
    [
      ['sugar', 'cake batter'],
      ['fire', 'sponge cake'],
      ['milk', 'cream cake'],
      ['sugar', 'frosted cake'],
      ['love', 'wedding cake'],
    ],
    [
      ['batter', 'fire', 'pancake'],
      ['milk', 'sugar', 'sweet milk'],
      ['flour', 'fire', 'bread'],
    ]
  ),
  chain(
    ['metal', 'electricity', 'sand', 'brain', 'human'],
    ['metal', 'electricity', 'wire'],
    [
      ['sand', 'chip'],
      ['electricity', 'computer'],
      ['metal', 'robot'],
      ['brain', 'ai'],
      ['human', 'android'],
    ],
    [
      ['brain', 'human', 'thought'],
      ['computer', 'human', 'programmer'],
      ['robot', 'electricity', 'charging'],
    ]
  ),
  chain(
    ['sand', 'fire', 'small', 'sky', 'light'],
    ['sand', 'fire', 'glass'],
    [
      ['small', 'lens'],
      ['sky', 'telescope'],
      ['sky', 'observatory'],
      ['light', 'star'],
      ['fire', 'supernova'],
    ],
    [
      ['glass', 'light', 'window'],
      ['lens', 'light', 'camera'],
      ['star', 'small', 'dwarf star'],
    ]
  ),
  chain(
    ['plant', 'sun', 'animal', 'time', 'cold'],
    ['plant', 'sun', 'flower'],
    [
      ['animal', 'bee'],
      ['time', 'hive'],
      ['plant', 'honey'],
      ['animal', 'bear'],
      ['cold', 'hibernation'],
    ],
    [
      ['flower', 'cold', 'frost'],
      ['bee', 'sun', 'summer'],
      ['plant', 'animal', 'herbivore'],
    ]
  ),
  chain(
    ['human', 'house', 'many', 'time', 'road'],
    ['human', 'house', 'family'],
    [
      ['many', 'tribe'],
      ['house', 'village'],
      ['time', 'town'],
      ['many', 'city'],
      ['road', 'traffic'],
    ],
    [
      ['house', 'many', 'street'],
      ['family', 'time', 'generation'],
      ['city', 'house', 'apartment'],
    ]
  ),
  chain(
    ['cotton', 'machine', 'human', 'color', 'money'],
    ['cotton', 'machine', 'thread'],
    [
      ['machine', 'fabric'],
      ['human', 'clothes'],
      ['color', 'fashion'],
      ['human', 'designer'],
      ['money', 'brand'],
    ],
    [
      ['cotton', 'color', 'dye'],
      ['fabric', 'color', 'pattern'],
      ['clothes', 'money', 'shopping'],
    ]
  ),
  chain(
    ['tree', 'water', 'ink', 'many', 'human'],
    ['tree', 'water', 'pulp'],
    [
      ['water', 'paper'],
      ['ink', 'page'],
      ['many', 'book'],
      ['many', 'library'],
      ['human', 'librarian'],
    ],
    [
      ['paper', 'human', 'writer'],
      ['book', 'human', 'reader'],
      ['tree', 'many', 'forest'],
    ]
  ),
  chain(
    ['water', 'cold', 'wind', 'mountain', 'sea'],
    ['water', 'cold', 'ice'],
    [
      ['wind', 'snow'],
      ['wind', 'blizzard'],
      ['mountain', 'avalanche'],
      ['cold', 'glacier'],
      ['sea', 'iceberg'],
    ],
    [
      ['snow', 'mountain', 'ski slope'],
      ['water', 'wind', 'wave'],
      ['ice', 'sea', 'ice floe'],
    ]
  ),
  chain(
    ['human', 'sword', 'gold', 'stone', 'crown'],
    ['human', 'sword', 'soldier'],
    [
      ['sword', 'knight'],
      ['gold', 'lord'],
      ['stone', 'castle'],
      ['crown', 'king'],
      ['crown', 'emperor'],
    ],
    [
      ['human', 'crown', 'prince'],
      ['sword', 'stone', 'excalibur'],
      ['king', 'gold', 'treasure'],
    ]
  ),
  chain(
    ['water', 'life', 'big', 'ancient', 'dark'],
    ['water', 'life', 'plankton'],
    [
      ['life', 'krill'],
      ['big', 'fish'],
      ['big', 'shark'],
      ['ancient', 'megalodon'],
      ['dark', 'sea monster'],
    ],
    [
      ['water', 'dark', 'abyss'],
      ['fish', 'water', 'school'],
      ['shark', 'big', 'whale shark'],
    ]
  ),
  chain(
    ['fire', 'oil', 'glass', 'electricity', 'human'],
    ['fire', 'oil', 'oil lamp'],
    [
      ['glass', 'lantern'],
      ['electricity', 'light bulb'],
      ['human', 'idea'],
      ['electricity', 'invention'],
      ['human', 'inventor'],
    ],
    [
      ['glass', 'fire', 'molten glass'],
      ['light bulb', 'glass', 'chandelier'],
      ['oil', 'electricity', 'generator'],
    ]
  ),
  chain(
    ['water', 'hot', 'air', 'cold', 'electricity'],
    ['water', 'hot', 'steam'],
    [
      ['air', 'cloud'],
      ['water', 'rain'],
      ['cold', 'sleet'],
      ['cold', 'hail'],
      ['electricity', 'thunderstorm'],
    ],
    [
      ['water', 'cold', 'ice'],
      ['air', 'hot', 'heatwave'],
      ['rain', 'air', 'drizzle'],
    ]
  ),
  chain(
    ['ball', 'foot', 'human', 'many', 'time'],
    ['ball', 'foot', 'football'],
    [
      ['human', 'player'],
      ['many', 'team'],
      ['ball', 'match'],
      ['many', 'tournament'],
      ['time', 'final'],
    ],
    [
      ['human', 'many', 'crowd'],
      ['match', 'time', 'overtime'],
      ['team', 'human', 'coach'],
    ]
  ),
  chain(
    ['human', 'love', 'time', 'house', 'money'],
    ['human', 'love', 'couple'],
    [
      ['time', 'marriage'],
      ['house', 'home'],
      ['love', 'family'],
      ['money', 'fortune'],
      ['house', 'mansion'],
    ],
    [
      ['couple', 'money', 'ring'],
      ['human', 'money', 'job'],
      ['home', 'money', 'rent'],
    ]
  ),
  chain(
    ['gold', 'metal', 'paper', 'time', 'computer'],
    ['gold', 'metal', 'coin'],
    [
      ['paper', 'money'],
      ['time', 'investment'],
      ['paper', 'stock'],
      ['computer', 'stock market'],
      ['time', 'profit'],
    ],
    [
      ['money', 'computer', 'online banking'],
      ['coin', 'time', 'antique'],
      ['paper', 'computer', 'printer'],
    ]
  ),
  chain(
    ['earth', 'fire', 'water', 'tree', 'life'],
    ['earth', 'fire', 'lava'],
    [
      ['earth', 'volcano'],
      ['water', 'island'],
      ['tree', 'jungle'],
      ['water', 'swamp'],
      ['life', 'crocodile'],
    ],
    [
      ['lava', 'water', 'obsidian'],
      ['earth', 'water', 'mud'],
      ['jungle', 'fire', 'smoke'],
    ]
  ),
  chain(
    ['stone', 'human', 'wood', 'many', 'metal'],
    ['stone', 'human', 'caveman'],
    [
      ['wood', 'hut'],
      ['stone', 'house'],
      ['many', 'street'],
      ['many', 'city'],
      ['metal', 'skyscraper'],
    ],
    [
      ['stone', 'wood', 'axe'],
      ['house', 'metal', 'garage'],
      ['caveman', 'stone', 'wheel'],
    ]
  ),
  chain(
    ['seed', 'water', 'sun', 'glass', 'human'],
    ['seed', 'water', 'sprout'],
    [
      ['sun', 'plant'],
      ['sun', 'flower'],
      ['water', 'nectar'],
      ['glass', 'perfume'],
      ['human', 'romance'],
    ],
    [
      ['sun', 'glass', 'greenhouse'],
      ['flower', 'human', 'bouquet'],
      ['water', 'glass', 'drink'],
    ]
  ),
  chain(
    ['milk', 'time', 'cold', 'sugar', 'fruit'],
    ['milk', 'time', 'yogurt'],
    [
      ['cold', 'frozen yogurt'],
      ['sugar', 'ice cream'],
      ['fruit', 'sundae'],
      ['fruit', 'banana split'],
      ['milk', 'milkshake'],
    ],
    [
      ['milk', 'cold', 'cream'],
      ['fruit', 'sugar', 'jam'],
      ['yogurt', 'fruit', 'smoothie'],
    ]
  ),
  chain(
    ['egg', 'milk', 'fire', 'sugar', 'flour'],
    ['egg', 'milk', 'custard'],
    [
      ['fire', 'flan'],
      ['sugar', 'creme brulee'],
      ['flour', 'tart'],
      ['fire', 'pie'],
      ['flour', 'bakery'],
    ],
    [
      ['egg', 'fire', 'fried egg'],
      ['flour', 'milk', 'batter'],
      ['custard', 'sugar', 'pudding'],
    ]
  ),
  chain(
    ['dust', 'gas', 'time', 'big', 'ice'],
    ['dust', 'gas', 'nebula'],
    [
      ['time', 'star'],
      ['dust', 'planet'],
      ['gas', 'gas giant'],
      ['big', 'jupiter'],
      ['ice', 'saturn'],
    ],
    [
      ['star', 'big', 'red giant'],
      ['planet', 'time', 'orbit'],
      ['ice', 'dust', 'comet'],
    ]
  ),
  chain(
    ['human', 'water', 'stone', 'magic', 'time'],
    ['human', 'water', 'fisherman'],
    [
      ['stone', 'port'],
      ['human', 'city'],
      ['magic', 'kingdom'],
      ['time', 'ruins'],
      ['water', 'atlantis'],
    ],
    [
      ['human', 'magic', 'wizard'],
      ['city', 'stone', 'temple'],
      ['port', 'water', 'ship'],
    ]
  ),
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
