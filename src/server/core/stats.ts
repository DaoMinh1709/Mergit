import type { PlayerStats } from '../../shared/api';

// What is saved per player. The streak shown to a player is worked out from it
// at read time, because a streak breaks on a day the player never opens.
export type SavedStats = {
  played: number;
  won: number;
  streak: number;
  maxStreak: number;
  // Day keys (YYYY-MM-DD) of the last game finished and the last game won.
  lastPlayed: string | null;
  lastWon: string | null;
};

export const emptyStats = (): SavedStats => ({
  played: 0,
  won: 0,
  streak: 0,
  maxStreak: 0,
  lastPlayed: null,
  lastWon: null,
});

export const previousDay = (day: string): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);

// Counts a finished game. A day is only ever counted once.
export const recordFinish = (
  stats: SavedStats,
  day: string,
  won: boolean
): SavedStats => {
  if (stats.lastPlayed === day) return stats;
  const streak = won
    ? stats.lastWon === previousDay(day)
      ? stats.streak + 1
      : 1
    : 0;
  return {
    played: stats.played + 1,
    won: stats.won + (won ? 1 : 0),
    streak,
    maxStreak: Math.max(stats.maxStreak, streak),
    lastPlayed: day,
    lastWon: won ? day : stats.lastWon,
  };
};

// The streak is still alive if the last win was today or yesterday (today's
// puzzle may not be played yet).
export const toPlayerStats = (
  stats: SavedStats,
  today: string
): PlayerStats => {
  const alive = stats.lastWon === today || stats.lastWon === previousDay(today);
  return {
    played: stats.played,
    won: stats.won,
    streak: alive ? stats.streak : 0,
    maxStreak: stats.maxStreak,
  };
};

export const parseStats = (raw: string | undefined): SavedStats => {
  if (!raw) return emptyStats();
  try {
    const saved: Partial<SavedStats> = JSON.parse(raw);
    return { ...emptyStats(), ...saved };
  } catch {
    return emptyStats();
  }
};
