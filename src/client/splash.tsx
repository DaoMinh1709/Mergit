import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-4 text-center dark:bg-gray-900">
      <h1 className="text-3xl font-black uppercase tracking-wide text-gray-900 dark:text-white">
        Merggit
      </h1>
      <p className="text-base text-gray-600 dark:text-gray-300">
        Merge words. Make today's target.
      </p>
      <button
        className="h-10 rounded-full bg-orange-600 px-6 font-semibold text-white transition-colors hover:bg-orange-700"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        Play
      </button>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
