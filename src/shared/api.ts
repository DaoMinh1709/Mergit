// The contract between client and server. Change it only when both halves agree.

// 🟩 path: the merge is a step towards today's target
// 🟨 off:  a real result, but not part of today's path
// ⬜ none: nothing happens
export type Outcome = 'path' | 'off' | 'none';

export type MergeRecord = {
  a: string;
  b: string;
  result: string | null;
  outcome: Outcome;
};

export type GameStatus = 'playing' | 'won' | 'lost';

export type GameState = {
  pool: string[];
  mergesLeft: number;
  history: MergeRecord[];
  status: GameStatus;
};

// What the client may see of a puzzle. The recipes stay on the server.
export type PuzzleView = {
  number: number;
  date: string;
  words: string[];
  target: string;
  depth: number;
  mergeBudget: number;
};

// A player's record across days. The streak counts days won in a row.
export type PlayerStats = {
  played: number;
  won: number;
  streak: number;
  maxStreak: number;
};

// How everyone did on today's puzzle.
export type DayStats = {
  played: number;
  won: number;
};

// How players rated today's puzzle, 1 to 5 stars.
export type PuzzleRating = {
  mine: number | null;
  average: number | null;
  count: number;
};

export type ErrorResponse = {
  type: 'error';
  message: string;
};

// GET /api/puzzle/today
export type TodayResponse = {
  type: 'today';
  puzzle: PuzzleView;
  state: GameState;
  stats: PlayerStats;
  today: DayStats;
  // Whether this player has already posted today's result as a comment.
  shared: boolean;
  rating: PuzzleRating;
};

// POST /api/merge
export type MergeRequest = {
  a: string;
  b: string;
};

export type MergeResponse = {
  type: 'merge';
  record: MergeRecord;
  state: GameState;
  stats: PlayerStats;
  today: DayStats;
};

// GET /api/summary: what the splash screen shows. Works logged out too.
export type SummaryResponse = {
  type: 'summary';
  number: number;
  date: string;
  status: GameStatus | 'new';
  stats: PlayerStats | null;
  today: DayStats;
};

// POST /api/share: posts the player's result as a comment on this post.
export type ShareResponse = {
  type: 'share';
  url: string;
};

// POST /api/rate: the player's stars for today's puzzle, once it is over.
// Rating again replaces the earlier stars.
export type RateRequest = {
  stars: number;
};

export type RateResponse = {
  type: 'rate';
  rating: PuzzleRating;
};

// POST /api/join: subscribes the player to this subreddit.
export type JoinResponse = {
  type: 'join';
};
