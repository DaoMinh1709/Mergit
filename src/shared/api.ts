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

export type ErrorResponse = {
  type: 'error';
  message: string;
};

// GET /api/puzzle/today
export type TodayResponse = {
  type: 'today';
  puzzle: PuzzleView;
  state: GameState;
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
};
