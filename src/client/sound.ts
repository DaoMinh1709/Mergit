// Small synthesized sound effects (Web Audio), so the game ships no audio
// files. Browsers only allow audio after a user gesture; every effect here is
// played from one, and the context is created on first use.

export type Sfx =
  | 'pick'
  | 'hover'
  | 'drop'
  | 'path'
  | 'off'
  | 'none'
  | 'win'
  | 'lose'
  | 'error';

const MUTE_KEY = 'merggit:muted';

const readMuted = (): boolean => {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
};

let muted = readMuted();
let ctx: AudioContext | null = null;

export const isMuted = (): boolean => muted;

export const setMuted = (value: boolean) => {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    // Storage can be blocked inside the Reddit webview; muting still works.
  }
};

const audio = (): AudioContext => {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};

type Note = {
  freq: number;
  // Glide to this pitch over the note.
  to?: number;
  at?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
};

const play = (c: AudioContext, n: Note) => {
  const start = c.currentTime + (n.at ?? 0);
  const end = start + n.dur;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = n.type ?? 'sine';
  osc.frequency.setValueAtTime(n.freq, start);
  if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, end);
  // Fast attack, exponential decay: a soft "pluck" rather than a beep.
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(n.gain ?? 0.1, start + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(amp).connect(c.destination);
  osc.start(start);
  osc.stop(end + 0.02);
};

const SOUNDS: Record<Sfx, Note[]> = {
  pick: [{ freq: 520, to: 780, dur: 0.07, type: 'triangle', gain: 0.07 }],
  hover: [{ freq: 980, dur: 0.045, gain: 0.035 }],
  drop: [{ freq: 360, to: 240, dur: 0.09, type: 'triangle', gain: 0.08 }],
  path: [
    { freq: 784, dur: 0.12, type: 'triangle', gain: 0.09 },
    { freq: 1175, at: 0.08, dur: 0.22, type: 'triangle', gain: 0.09 },
    { freq: 2350, at: 0.08, dur: 0.18, gain: 0.025 },
  ],
  off: [
    { freq: 523, dur: 0.12, type: 'triangle', gain: 0.08 },
    { freq: 494, at: 0.1, dur: 0.2, type: 'triangle', gain: 0.07 },
  ],
  none: [{ freq: 190, to: 85, dur: 0.18, gain: 0.16 }],
  win: [
    { freq: 523, dur: 0.16, type: 'triangle', gain: 0.09 },
    { freq: 659, at: 0.09, dur: 0.16, type: 'triangle', gain: 0.09 },
    { freq: 784, at: 0.18, dur: 0.16, type: 'triangle', gain: 0.09 },
    { freq: 1047, at: 0.27, dur: 0.5, type: 'triangle', gain: 0.1 },
    { freq: 1568, at: 0.27, dur: 0.5, gain: 0.035 },
  ],
  lose: [
    { freq: 392, dur: 0.2, type: 'triangle', gain: 0.08 },
    { freq: 330, at: 0.16, dur: 0.2, type: 'triangle', gain: 0.08 },
    { freq: 262, at: 0.32, dur: 0.45, type: 'triangle', gain: 0.08 },
  ],
  error: [{ freq: 150, dur: 0.12, type: 'square', gain: 0.03 }],
};

export const playSfx = (sfx: Sfx) => {
  if (muted) return;
  try {
    const c = audio();
    for (const note of SOUNDS[sfx]) play(c, note);
  } catch {
    // No audio support: the game is fully playable without sound.
  }
};

// A short buzz on phones that support it, for a successful merge.
export const buzz = (ms: number) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Not supported: ignore.
  }
};
