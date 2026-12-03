import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type {
  GameState,
  MergeRecord,
  Outcome,
  PuzzleView,
} from '../shared/api';
import { useGame } from './hooks/useGame';

const EMOJI: Record<Outcome, string> = { path: '🟩', off: '🟨', none: '⬜' };

const describe = (r: MergeRecord): string => {
  const pair = `${r.a} + ${r.b}`;
  if (r.outcome === 'path') return `${pair} = ${r.result}`;
  if (r.outcome === 'off')
    return `${pair} = ${r.result}, but not on today's path`;
  return `${pair}: nothing happens`;
};

const MergeDots = ({ left, total }: { left: number; total: number }) => (
  <div className="flex gap-1.5" aria-label={`${left} of ${total} merges left`}>
    {Array.from({ length: total }, (_, i) => (
      <span
        key={i}
        className={`h-2.5 w-2.5 rounded-full ${
          i < left ? 'bg-orange-500' : 'bg-gray-300 dark:bg-gray-700'
        }`}
      />
    ))}
  </div>
);

const EndPanel = ({
  puzzle,
  state,
}: {
  puzzle: PuzzleView;
  state: GameState;
}) => (
  <div className="flex flex-col items-center gap-2 text-center">
    <p className="text-xl font-bold">
      {state.status === 'won' ? 'Solved!' : 'Out of merges'}
    </p>
    <p className="text-2xl tracking-widest">
      {state.history.map((h) => EMOJI[h.outcome]).join('')}
    </p>
    <p className="text-sm text-gray-500 dark:text-gray-400">
      Merggit #{puzzle.number} · {state.history.length}/{puzzle.mergeBudget}{' '}
      merges · new puzzle tomorrow
    </p>
  </div>
);

const Board = ({
  puzzle,
  state,
  busy,
  notice,
  merge,
}: {
  puzzle: PuzzleView;
  state: GameState;
  busy: boolean;
  notice: string | null;
  merge: (a: string, b: string) => Promise<MergeRecord | null>;
}) => {
  const [selected, setSelected] = useState<string | null>(null);
  const last = state.history.at(-1);
  const playing = state.status === 'playing';

  const tap = (word: string) => {
    if (busy || !playing) return;
    if (selected === null) return setSelected(word);
    if (selected === word) return setSelected(null);
    setSelected(null);
    void merge(selected, word);
  };

  return (
    <div className="flex min-h-screen flex-col items-center gap-6 bg-white px-4 py-6 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <header className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">
        Merggit #{puzzle.number} · {puzzle.date}
      </header>

      <section className="flex flex-col items-center gap-2">
        <p className="text-sm text-gray-500 dark:text-gray-400">Make</p>
        <p className="text-4xl font-black uppercase">{puzzle.target}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {puzzle.depth} merges deep · {state.mergesLeft} merges left
        </p>
        <MergeDots left={state.mergesLeft} total={puzzle.mergeBudget} />
      </section>

      <p className="min-h-6 text-center text-sm" aria-live="polite">
        {notice ??
          (last
            ? `${EMOJI[last.outcome]} ${describe(last)}`
            : 'Tap two words to merge them.')}
      </p>

      {playing ? (
        <div className="flex max-w-sm flex-wrap justify-center gap-3">
          {state.pool.map((word) => (
            <button
              key={word}
              onClick={() => tap(word)}
              disabled={busy}
              className={`rounded-xl border-2 px-4 py-3 text-lg font-bold uppercase transition-colors ${
                selected === word
                  ? 'border-orange-500 bg-orange-100 dark:bg-orange-950'
                  : 'border-gray-300 bg-gray-50 hover:border-gray-400 dark:border-gray-700 dark:bg-gray-800'
              }`}
            >
              {word}
            </button>
          ))}
        </div>
      ) : (
        <EndPanel puzzle={puzzle} state={state} />
      )}

      {state.history.length > 0 && (
        <ol className="flex w-full max-w-sm flex-col gap-1 text-sm text-gray-600 dark:text-gray-300">
          {state.history.map((h, i) => (
            <li key={i}>
              {EMOJI[h.outcome]} {describe(h)}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

export const App = () => {
  const { phase, busy, notice, merge } = useGame();

  if (phase.kind !== 'ready') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-4 text-center text-gray-600 dark:bg-gray-900 dark:text-gray-300">
        {phase.kind === 'loading' ? 'Loading…' : phase.message}
      </div>
    );
  }
  return (
    <Board
      puzzle={phase.puzzle}
      state={phase.state}
      busy={busy}
      notice={notice}
      merge={merge}
    />
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
