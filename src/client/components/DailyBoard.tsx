import { useEffect, useRef, useState, type ReactNode } from 'react';
import { showToast } from '@devvit/web/client';
import type {
  GameState,
  MergeRecord,
  Outcome,
  PuzzleView,
} from '../../shared/api';
import { useDragMerge } from '../hooks/useDragMerge';
import { buzz, isMuted, playSfx, setMuted } from '../sound';

const EMOJI: Record<Outcome, string> = { path: '🟩', off: '🟨', none: '⬜' };

const SQUARE: Record<Outcome, string> = {
  path: 'bg-hit',
  off: 'bg-near',
  none: 'bg-blank',
};

const OUTCOME_LABEL: Record<Outcome, string> = {
  path: 'on the chain',
  off: 'a real word, but off the chain',
  none: 'no reaction',
};

// The fuse animation shows for at least this long, so a fast server answer
// still reads as "these two combined".
const MIN_FUSE_MS = 240;
// Long enough for the slowest effect (the decoy word rising away).
const EFFECT_MS = 1300;
const HELP_KEY = 'merggit:help-seen';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const helpSeen = () => {
  try {
    return localStorage.getItem(HELP_KEY) === '1';
  } catch {
    return false;
  }
};

const markHelpSeen = () => {
  try {
    localStorage.setItem(HELP_KEY, '1');
  } catch {
    // Storage can be blocked in the iframe; the help just shows again.
  }
};

const longDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

type Effect = {
  id: number;
  pop?: string;
  shake?: string[];
  ghost?: { on: string; text: string };
};

type Bind = ReturnType<ReturnType<typeof useDragMerge>['bind']>;

const shareText = (puzzle: PuzzleView, state: GameState) => {
  const score =
    state.status === 'won'
      ? `${state.history.length}/${puzzle.mergeBudget}`
      : `X/${puzzle.mergeBudget}`;
  return `Merggit #${puzzle.number} ${score}\n${state.history
    .map((h) => EMOJI[h.outcome])
    .join('')}`;
};

const Icon = ({ d, className }: { d: string; className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    className={className ?? 'h-5 w-5'}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);

const SoundToggle = () => {
  const [muted, setMutedState] = useState(isMuted);
  const toggle = () => {
    setMuted(!muted);
    setMutedState(!muted);
    if (muted) playSfx('pick');
  };
  return (
    <button
      onClick={toggle}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      aria-pressed={!muted}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-tile"
    >
      <Icon
        d={
          muted
            ? 'M11 5 6 9H3v6h3l5 4V5Zm11 4-6 6m0-6 6 6'
            : 'M11 5 6 9H3v6h3l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13'
        }
      />
    </button>
  );
};

// Spare merges are lives: each miss costs one, like Connections' mistakes.
const Mistakes = ({ left, total }: { left: number; total: number }) => (
  <div
    className="flex items-center justify-center gap-2.5 text-sm"
    role="status"
    aria-label={`${left} of ${total} mistakes remaining`}
  >
    <span className="text-ink">Mistakes remaining:</span>
    <span className="flex gap-2" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-3.5 w-3.5 rounded-full bg-dot transition-all duration-500 ${
            i < left ? '' : 'scale-0'
          }`}
        />
      ))}
    </span>
  </div>
);

type ChipProps = {
  word: string;
  kind: 'given' | 'head';
  selected: boolean;
  target: boolean;
  fusing: boolean;
  effect: Effect | null;
  disabled: boolean;
  bind: Bind;
  onKeyTap: (word: string) => void;
};

// A draggable word tile: beige for given words, green for the newest word
// of the chain.
const Chip = ({
  word,
  kind,
  selected,
  target,
  fusing,
  effect,
  disabled,
  bind,
  onKeyTap,
}: ChipProps) => {
  const motion = fusing
    ? 'tile-fusing'
    : effect?.pop === word
      ? 'tile-pop'
      : effect?.shake?.includes(word)
        ? 'tile-shake'
        : '';
  const look = target
    ? 'bg-reddit text-white'
    : selected
      ? 'bg-dot text-sheet'
      : kind === 'head'
        ? 'bg-hit text-white'
        : 'bg-tile text-tile-ink';
  const size =
    kind === 'head'
      ? 'h-9 min-w-24 px-4 text-sm [@media(max-height:700px)]:h-7 [@media(max-height:700px)]:text-xs'
      : 'h-12 min-w-[4.5rem] px-4 text-[0.95rem] [@media(max-height:700px)]:h-10';
  return (
    <span className="relative inline-flex">
      <button
        {...bind}
        // Pointer presses go through the drag hook; this is the keyboard.
        onClick={(e) => {
          if (e.detail === 0) onKeyTap(word);
        }}
        disabled={disabled}
        aria-pressed={selected}
        className={`tile rounded-md font-bold uppercase tracking-wide ${size} ${look} ${
          target ? 'tile-target' : ''
        } ${motion}`}
      >
        {word}
      </button>
      {effect?.ghost?.on === word && (
        <span
          key={effect.id}
          className="ghost pointer-events-none absolute left-1/2 top-0 z-10 whitespace-nowrap rounded-md bg-near px-3 py-1 text-sm font-bold uppercase tracking-wide text-white"
        >
          {effect.ghost.text}
        </span>
      )}
    </span>
  );
};

type ChainTone = 'found' | 'target' | 'won' | 'next' | 'empty' | 'start';

const CHAIN_LOOK: Record<ChainTone, string> = {
  found: 'bg-hit text-white',
  won: 'joint-in bg-reddit text-white',
  target: 'border-2 border-reddit text-reddit',
  next: 'border-2 border-dashed border-ink text-ink',
  empty: 'border-2 border-dashed border-line text-faint',
  start: 'bg-tile text-tile-ink',
};

// A word sitting in the chain (not draggable).
const ChainWord = ({
  children,
  tone,
}: {
  children: ReactNode;
  tone: ChainTone;
}) => (
  <span
    className={`inline-flex h-9 min-w-24 items-center justify-center rounded-md px-4 text-sm [@media(max-height:700px)]:h-7 [@media(max-height:700px)]:text-xs font-bold uppercase tracking-wide ${CHAIN_LOOK[tone]}`}
  >
    {children}
  </span>
);

// The join between two words of the chain, labelled with the word added.
const Joint = ({
  state,
  label,
  grow,
}: {
  state: 'done' | 'next' | 'open';
  label: string | null;
  grow: boolean;
}) => (
  <div className="relative flex min-h-2.5 w-full flex-1 justify-center">
    <span
      key={state}
      className={`w-0 border-l-2 ${
        state === 'done'
          ? `border-ink ${grow ? 'rail-grow' : ''}`
          : state === 'next'
            ? 'border-dashed border-ink'
            : 'border-dashed border-line'
      }`}
      aria-hidden="true"
    />
    {label && (
      <span
        className={`absolute top-1/2 left-1/2 ml-3 -translate-y-1/2 text-xs font-bold whitespace-nowrap uppercase tracking-wide ${
          state === 'done' ? 'link-enter text-muted' : 'text-ink'
        }`}
      >
        + {label}
      </span>
    )}
  </div>
);

type ChainProps = {
  puzzle: PuzzleView;
  state: GameState;
  head: string | null;
  renderHead: (word: string) => ReactNode;
};

// The signature: the puzzle drawn as its chain of words, from the first
// pair down to the target, joined link by link as the player finds them.
const Chain = ({ puzzle, state, head, renderHead }: ChainProps) => {
  const links = state.history.filter((h) => h.outcome === 'path');
  const found = links.length;
  const playing = state.status === 'playing';
  const first = links[0];

  // The word each later merge added to the chain.
  const added = (k: number) => {
    const link = links[k];
    const prev = links[k - 1];
    if (!link || !prev) return null;
    return link.a === prev.result ? link.b : link.a;
  };

  return (
    <ol
      className="flex h-full flex-col items-center"
      aria-label={`Chain of words, ${found} of ${puzzle.depth} links found`}
    >
      <li className="flex items-center gap-2">
        {first ? (
          <>
            <ChainWord tone="start">{first.a}</ChainWord>
            <span className="font-bold text-muted">+</span>
            <ChainWord tone="start">{first.b}</ChainWord>
          </>
        ) : (
          <>
            <ChainWord tone={playing ? 'next' : 'empty'}>?</ChainWord>
            <span className="font-bold text-muted">+</span>
            <ChainWord tone={playing ? 'next' : 'empty'}>?</ChainWord>
          </>
        )}
      </li>
      {Array.from({ length: puzzle.depth }, (_, k) => {
        const link = links[k];
        const isTarget = k === puzzle.depth - 1;
        const isNext = !link && k === found && playing;
        const isNewest = link !== undefined && k === found - 1;
        const word = link?.result;
        return (
          <li key={k} className="flex w-full flex-1 flex-col items-center">
            <Joint
              state={link ? 'done' : isNext ? 'next' : 'open'}
              label={link ? added(k) : isNext && k > 0 ? '?' : null}
              grow={isNewest}
            />
            {link && word ? (
              isTarget ? (
                <ChainWord tone="won">{word}</ChainWord>
              ) : isNewest && playing && head === word ? (
                renderHead(word)
              ) : (
                <ChainWord tone="found">{word}</ChainWord>
              )
            ) : isTarget ? (
              <ChainWord tone="target">{puzzle.target}</ChainWord>
            ) : (
              <ChainWord tone={isNext ? 'next' : 'empty'}>?</ChainWord>
            )}
          </li>
        );
      })}
    </ol>
  );
};

const ResultPanel = ({
  puzzle,
  state,
}: {
  puzzle: PuzzleView;
  state: GameState;
}) => {
  const [copied, setCopied] = useState(false);
  const won = state.status === 'won';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText(puzzle, state));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      try {
        showToast('Result copied. Paste it in the comments!');
      } catch {
        // Outside Reddit there is no toast; the button label says it.
      }
    } catch {
      playSfx('error');
    }
  };
  return (
    <div className="status-enter flex flex-col items-center gap-3 text-center">
      <p className="text-xl font-extrabold">
        {won ? 'Chain complete!' : 'Next time!'}
      </p>
      <ol className="flex gap-1.5" aria-label="Your merges">
        {state.history.map((h, i) => (
          <li
            key={i}
            className={`h-6 w-6 rounded-[4px] ${SQUARE[h.outcome]}`}
            aria-label={OUTCOME_LABEL[h.outcome]}
          />
        ))}
      </ol>
      <button
        onClick={() => void copy()}
        className="flex h-12 min-w-44 items-center justify-center gap-2 rounded-full bg-pill px-6 text-base font-semibold text-pill-ink transition-opacity hover:opacity-90"
      >
        <Icon
          className="h-[18px] w-[18px]"
          d={copied ? 'm5 12 5 5L20 7' : 'M9 9h10v10H9zM5 15V5h10'}
        />
        {copied ? 'Copied' : 'Share result'}
      </button>
      <p className="text-xs text-muted">New puzzle tomorrow.</p>
    </div>
  );
};

export const DailyBoard = ({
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
  const [hovered, setHovered] = useState<string | null>(null);
  const [fusing, setFusing] = useState<[string, string] | null>(null);
  const [effect, setEffect] = useState<Effect | null>(null);
  const [help, setHelp] = useState(
    () => state.history.length === 0 && !helpSeen()
  );
  const playing = state.status === 'playing';

  // Win and loss sounds, only when the game ends while on screen.
  const status = useRef(state.status);
  useEffect(() => {
    if (status.current === 'playing' && state.status !== 'playing') {
      playSfx(state.status === 'won' ? 'win' : 'lose');
      if (state.status === 'won') buzz(40);
    }
    status.current = state.status;
  }, [state.status]);

  // Clear an effect once it has played, so the next one can play again.
  useEffect(() => {
    if (!effect) return;
    const t = setTimeout(() => setEffect(null), EFFECT_MS);
    return () => clearTimeout(t);
  }, [effect]);

  const runMerge = async (a: string, b: string): Promise<Outcome | null> => {
    setSelected(null);
    setFusing([a, b]);
    playSfx('drop');
    const started = performance.now();
    const record = await merge(a, b);
    const wait = MIN_FUSE_MS - (performance.now() - started);
    if (wait > 0) await sleep(wait);
    setFusing(null);
    if (!record) {
      playSfx('error');
      return null;
    }
    if (help) {
      setHelp(false);
      markHelpSeen();
    }
    const id = Date.now();
    if (record.outcome === 'path' && record.result) {
      if (record.result !== puzzle.target) playSfx('path');
      buzz(12);
      setEffect({ id, pop: record.result });
    } else if (record.outcome === 'off' && record.result) {
      playSfx('off');
      setEffect({ id, shake: [a, b], ghost: { on: b, text: record.result } });
    } else {
      playSfx('none');
      setEffect({ id, shake: [a, b] });
    }
    return record.outcome;
  };

  const tap = (word: string) => {
    if (busy || !playing) return;
    if (selected === null) {
      playSfx('pick');
      setSelected(word);
      return;
    }
    if (selected === word) {
      setSelected(null);
      return;
    }
    void runMerge(selected, word);
  };

  const { bind } = useDragMerge({
    enabled: playing && !busy,
    onDrop: runMerge,
    onTap: tap,
    onLift: () => {
      setSelected(null);
      playSfx('pick');
    },
    onHover: (word) => {
      setHovered(word);
      if (word) playSfx('hover');
    },
  });

  const given = state.pool.filter((w) => puzzle.words.includes(w));
  const made = state.pool.filter((w) => !puzzle.words.includes(w));
  const head = made.at(-1) ?? null;
  const found = state.history.filter((h) => h.outcome === 'path').length;
  const spare = puzzle.mergeBudget - puzzle.depth;
  const lives = Math.max(
    0,
    Math.min(spare, state.mergesLeft - (puzzle.depth - found))
  );

  const chip = (word: string, kind: 'given' | 'head') => (
    <Chip
      key={word}
      word={word}
      kind={kind}
      selected={selected === word}
      target={hovered === word}
      fusing={fusing?.includes(word) ?? false}
      effect={effect}
      disabled={!playing}
      bind={bind(word)}
      onKeyTap={tap}
    />
  );

  const last = state.history.at(-1);
  const feedback: { square: Outcome | null; text: string } = notice
    ? { square: null, text: notice }
    : selected
      ? { square: null, text: `${selected} + … tap another word` }
      : last
        ? {
            square: last.outcome,
            text:
              last.outcome === 'path'
                ? `${last.a} + ${last.b} = ${last.result}`
                : last.outcome === 'off'
                  ? `${last.a} + ${last.b} = ${last.result}. Not on the chain.`
                  : `${last.a} + ${last.b}: nothing happens.`,
          }
        : {
            square: null,
            text:
              help && playing
                ? 'Drag a word onto another, or tap two words, to merge them.'
                : '',
          };

  return (
    <div className="mx-auto flex h-full w-full max-w-lg flex-col">
      <header className="-mx-4 flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
        <p className="text-lg font-extrabold tracking-tight">Merggit</p>
        <p className="text-xs font-semibold text-muted">
          #{puzzle.number} · {longDate(puzzle.date)}
        </p>
        <SoundToggle />
      </header>

      <p className="shrink-0 pt-3 pb-2 text-center text-base [@media(max-height:700px)]:pt-2">
        Link words to make{' '}
        <span className="font-extrabold text-reddit uppercase">
          {puzzle.target}
        </span>
        .
      </p>

      {/* The chain takes whatever height is left. */}
      <section className="min-h-0 flex-1 overflow-y-auto py-1 [scrollbar-width:none]">
        <Chain
          puzzle={puzzle}
          state={state}
          head={head}
          renderHead={(word) => chip(word, 'head')}
        />
      </section>

      <section
        className="flex shrink-0 flex-col items-center gap-3 pt-3"
        aria-label={playing ? 'Given words' : 'Result'}
      >
        <p
          key={`${state.history.length}-${notice ?? ''}-${selected ?? ''}`}
          className={`status-enter flex min-h-5 items-center gap-2 text-center text-sm font-semibold ${
            help && playing && !last
              ? 'coach rounded-md bg-pill px-3 py-2 text-pill-ink'
              : ''
          }`}
          aria-live="polite"
        >
          {feedback.square && (
            <span
              className={`h-4 w-4 shrink-0 rounded-[3px] ${SQUARE[feedback.square]}`}
              role="img"
              aria-label={OUTCOME_LABEL[feedback.square]}
            />
          )}
          <span className="first-letter:uppercase">{feedback.text}</span>
        </p>

        {playing ? (
          <>
            <div className="flex flex-wrap justify-center gap-2">
              {given.map((w) => chip(w, 'given'))}
            </div>
            <Mistakes left={lives} total={spare} />
          </>
        ) : (
          <ResultPanel puzzle={puzzle} state={state} />
        )}
      </section>
    </div>
  );
};
