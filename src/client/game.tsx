import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DailyBoard } from './components/DailyBoard';
import { useGame } from './hooks/useGame';

export const App = () => {
  const { phase, busy, notice, merge, share, rate, join } = useGame();

  return (
    <div className="h-[100dvh] overflow-hidden bg-ground px-4 pt-0 pb-[max(1rem,env(safe-area-inset-bottom))] font-sans text-ink antialiased">
      {phase.kind === 'ready' ? (
        <DailyBoard
          puzzle={phase.puzzle}
          state={phase.state}
          stats={phase.stats}
          today={phase.today}
          shared={phase.shared}
          rating={phase.rating}
          busy={busy}
          notice={notice}
          merge={merge}
          share={share}
          rate={rate}
          join={join}
        />
      ) : (
        <p className="flex h-full items-center justify-center font-medium text-muted">
          {phase.kind === 'loading' ? 'Loading…' : phase.message}
        </p>
      )}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
