import { useCallback, useEffect, useState } from 'react';
import type {
  ErrorResponse,
  GameState,
  MergeRecord,
  MergeResponse,
  PuzzleView,
  TodayResponse,
} from '../../shared/api';

export type GamePhase =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; puzzle: PuzzleView; state: GameState };

export const useGame = () => {
  const [phase, setPhase] = useState<GamePhase>({ kind: 'loading' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/puzzle/today');
        const data: TodayResponse | ErrorResponse = await res.json();
        if (data.type === 'error') {
          setPhase({ kind: 'error', message: data.message });
          return;
        }
        setPhase({ kind: 'ready', puzzle: data.puzzle, state: data.state });
      } catch (err) {
        console.error('Failed to load puzzle', err);
        setPhase({ kind: 'error', message: "Couldn't load today's puzzle." });
      }
    };
    void load();
  }, []);

  // Resolves to the merge that happened, or null if the server refused it.
  const merge = useCallback(
    async (a: string, b: string): Promise<MergeRecord | null> => {
      setBusy(true);
      setNotice(null);
      try {
        const res = await fetch('/api/merge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ a, b }),
        });
        const data: MergeResponse | ErrorResponse = await res.json();
        if (data.type === 'error') {
          setNotice(data.message);
          return null;
        }
        setPhase((prev) =>
          prev.kind === 'ready' ? { ...prev, state: data.state } : prev
        );
        return data.record;
      } catch (err) {
        console.error('Failed to merge', err);
        setNotice('Something went wrong. Try again.');
        return null;
      } finally {
        setBusy(false);
      }
    },
    []
  );

  return { phase, busy, notice, merge } as const;
};
