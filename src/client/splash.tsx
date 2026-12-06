import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { ErrorResponse, SummaryResponse } from '../shared/api';

const longDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

const CTA: Record<SummaryResponse['status'], string> = {
  new: 'Play',
  playing: 'Continue',
  won: 'See your result',
  lost: 'See your result',
};

// The small print under Play: your streak and record, how everyone did.
const facts = (summary: SummaryResponse | null): string[] => {
  if (!summary) return [];
  const out: string[] = [];
  const stats = summary.stats;
  if (stats && stats.streak > 0) out.push(`🔥 ${stats.streak}-day streak`);
  if (stats && stats.played > 0) {
    out.push(`${stats.won}/${stats.played} won`);
  }
  const { played, won } = summary.today;
  if (played > 0) {
    out.push(`${Math.round((won / played) * 100)}% solved today`);
  }
  return out;
};

export const Splash = () => {
  const [summary, setSummary] = useState<SummaryResponse | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/summary');
        const data: SummaryResponse | ErrorResponse = await res.json();
        if (data.type === 'summary') setSummary(data);
      } catch (err) {
        // The splash still works without it: just the title and Play.
        console.error('Failed to load summary', err);
      }
    };
    void load();
  }, []);

  const done = summary?.status === 'won' || summary?.status === 'lost';

  return (
    <div className="flex h-full min-h-screen flex-col items-center justify-center gap-3 bg-ground px-4 text-center font-sans text-ink antialiased">
      <p className="h-4 text-xs font-semibold text-muted">
        {summary ? `#${summary.number} · ${longDate(summary.date)}` : ''}
      </p>
      <h1 className="text-4xl font-extrabold tracking-tight">Merggit</h1>
      <p className="text-base text-muted">
        {done
          ? summary.status === 'won'
            ? 'You finished today’s chain.'
            : 'Today’s chain got away.'
          : 'Merge words, one link at a time, to make today’s target.'}
      </p>
      <button
        className="mt-1 h-12 min-w-44 rounded-full bg-reddit px-6 text-base font-semibold text-white transition-opacity hover:opacity-90"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        {CTA[summary?.status ?? 'new']}
      </button>
      <p className="flex h-4 items-center gap-3 text-xs text-muted">
        {facts(summary).map((fact) => (
          <span key={fact}>{fact}</span>
        ))}
      </p>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
