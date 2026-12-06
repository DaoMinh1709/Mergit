import type { GameState, Outcome, PuzzleView } from './api';

export const EMOJI: Record<Outcome, string> = {
  path: '🟩',
  off: '🟨',
  none: '⬜',
};

// The Wordle-style result: a title line and one square per merge.
export const shareLines = (
  puzzle: Pick<PuzzleView, 'number' | 'mergeBudget'>,
  state: GameState
): [string, string] => {
  const score =
    state.status === 'won'
      ? `${state.history.length}/${puzzle.mergeBudget}`
      : `X/${puzzle.mergeBudget}`;
  return [
    `Merggit #${puzzle.number} ${score}`,
    state.history.map((h) => EMOJI[h.outcome]).join(''),
  ];
};
