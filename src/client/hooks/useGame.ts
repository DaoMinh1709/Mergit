import { useCallback, useEffect, useState } from 'react';
import type {
  DayStats,
  ErrorResponse,
  JoinResponse,
  GameState,
  MergeRecord,
  MergeResponse,
  PlayerStats,
  PuzzleRating,
  PuzzleView,
  RateResponse,
  ShareResponse,
  TodayResponse,
} from '../../shared/api';

export type GamePhase =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ready';
      puzzle: PuzzleView;
      state: GameState;
      stats: PlayerStats;
      today: DayStats;
      shared: boolean;
      rating: PuzzleRating;
    };

export type ActionResult =
  { ok: true; url?: string } | { ok: false; message: string };

const post = async <T>(
  path: string,
  body?: unknown
): Promise<T | ErrorResponse> => {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? null : JSON.stringify(body),
  });
  const data: T | ErrorResponse = await res.json();
  return data;
};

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
        setPhase({
          kind: 'ready',
          puzzle: data.puzzle,
          state: data.state,
          stats: data.stats,
          today: data.today,
          shared: data.shared,
          rating: data.rating,
        });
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
          prev.kind === 'ready'
            ? {
                ...prev,
                state: data.state,
                stats: data.stats,
                today: data.today,
              }
            : prev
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

  // Posts the result as a comment on this post, as the player.
  const share = useCallback(async (): Promise<ActionResult> => {
    try {
      const data = await post<ShareResponse>('/api/share');
      if (data.type === 'error') return { ok: false, message: data.message };
      setPhase((prev) =>
        prev.kind === 'ready' ? { ...prev, shared: true } : prev
      );
      return { ok: true, url: data.url };
    } catch (err) {
      console.error('Failed to share', err);
      return { ok: false, message: "Couldn't post your comment." };
    }
  }, []);

  const rate = useCallback(async (stars: number): Promise<ActionResult> => {
    try {
      const data = await post<RateResponse>('/api/rate', { stars });
      if (data.type === 'error') return { ok: false, message: data.message };
      setPhase((prev) =>
        prev.kind === 'ready' ? { ...prev, rating: data.rating } : prev
      );
      return { ok: true };
    } catch (err) {
      console.error('Failed to rate', err);
      return { ok: false, message: "Couldn't save your rating." };
    }
  }, []);

  const join = useCallback(async (): Promise<ActionResult> => {
    try {
      const data = await post<JoinResponse>('/api/join');
      if (data.type === 'error') return { ok: false, message: data.message };
      return { ok: true };
    } catch (err) {
      console.error('Failed to join', err);
      return { ok: false, message: "Couldn't join right now." };
    }
  }, []);

  return { phase, busy, notice, merge, share, rate, join } as const;
};
