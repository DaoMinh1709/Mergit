import { useCallback, useLayoutEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Outcome } from '../../shared/api';

// Drag one tile onto another to merge them. Works with touch, pen and mouse
// through Pointer Events. While dragging, the tile is moved by writing its
// transform directly (one write per animation frame), so React does not
// re-render on every pointer move.

export type DragMergeOptions = {
  enabled: boolean;
  // Resolves to the merge outcome, or null if the merge was refused.
  onDrop: (from: string, to: string) => Promise<Outcome | null>;
  // A press that did not move: the tap-to-merge path.
  onTap: (word: string) => void;
  onLift: (word: string) => void;
  onHover: (word: string | null) => void;
};

type Drag = {
  word: string;
  el: HTMLElement;
  pointerId: number;
  x0: number;
  y0: number;
  dx: number;
  dy: number;
  lastX: number;
  tilt: number;
  moved: boolean;
  over: string | null;
  home: DOMRect;
  targets: Map<string, DOMRect>;
  frame: number;
};

// Movement before a press becomes a drag, so taps stay taps.
const DRAG_THRESHOLD_PX = 6;
// Drop targets are a little larger than the tiles, to forgive fingers.
const HIT_SLOP_PX = 10;
const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const liftTransform = (d: Drag) =>
  `translate3d(${d.dx}px, ${d.dy}px, 0) scale(${reducedMotion() ? 1 : 1.08}) rotate(${d.tilt}deg)`;

const hitTest = (d: Drag, x: number, y: number): string | null => {
  for (const [word, r] of d.targets) {
    if (
      x >= r.left - HIT_SLOP_PX &&
      x <= r.right + HIT_SLOP_PX &&
      y >= r.top - HIT_SLOP_PX &&
      y <= r.bottom + HIT_SLOP_PX
    ) {
      return word;
    }
  }
  return null;
};

const center = (r: DOMRect) => ({
  x: r.left + r.width / 2,
  y: r.top + r.height / 2,
});

// Glides a released tile from where it was dropped back to its place.
const settleHome = (el: HTMLElement, from: string) => {
  el.style.transform = '';
  if (reducedMotion()) return;
  el.animate([{ transform: from }, { transform: 'none' }], {
    duration: 320,
    easing: EASE_OUT,
  });
};

const endLift = (d: Drag) => {
  if (d.frame) cancelAnimationFrame(d.frame);
  d.el.classList.remove('tile-lifted');
};

// Flies the tile into the target, waits for the merge, then shows the result:
// a given word reappears in place; a failed merge flies back out.
const dropOn = async (
  d: Drag,
  target: string,
  onDrop: DragMergeOptions['onDrop']
) => {
  const from = liftTransform(d);
  const goal = d.targets.get(target);
  const reduced = reducedMotion();
  let to = 'none';
  let fly: Animation | null = null;
  if (goal && !reduced) {
    const a = center(d.home);
    const b = center(goal);
    to = `translate3d(${b.x - a.x}px, ${b.y - a.y}px, 0) scale(0.7)`;
    d.el.style.transform = '';
    fly = d.el.animate(
      [
        { transform: from, opacity: 1 },
        { transform: to, opacity: 0 },
      ],
      { duration: 180, easing: EASE_OUT, fill: 'forwards' }
    );
  } else {
    d.el.style.transform = '';
  }

  const outcome = await onDrop(d.word, target);
  // A made word that was merged away is no longer on the board.
  if (!d.el.isConnected) return;
  fly?.cancel();
  if (reduced) return;
  if (outcome === 'path') {
    // A given word: it stays, so it reappears in its place.
    d.el.animate(
      [
        { opacity: 0, transform: 'scale(0.85)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 260, easing: EASE_OUT }
    );
  } else {
    // Nothing was made: the tile flies back out of the target.
    d.el.animate(
      [
        { transform: to, opacity: 0.3 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 380, easing: EASE_OUT }
    );
  }
};

export const useDragMerge = (options: DragMergeOptions) => {
  const opts = useRef(options);
  useLayoutEffect(() => {
    opts.current = options;
  });
  const tiles = useRef(new Map<string, HTMLElement>());
  const drag = useRef<Drag | null>(null);

  const bind = useCallback(
    (word: string) => ({
      ref: (el: HTMLElement | null) => {
        if (el) tiles.current.set(word, el);
        else tiles.current.delete(word);
      },
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        if (!opts.current.enabled || drag.current) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const el = e.currentTarget;
        el.setPointerCapture(e.pointerId);
        const targets = new Map<string, DOMRect>();
        for (const [w, t] of tiles.current) {
          if (w !== word) targets.set(w, t.getBoundingClientRect());
        }
        drag.current = {
          word,
          el,
          pointerId: e.pointerId,
          x0: e.clientX,
          y0: e.clientY,
          dx: 0,
          dy: 0,
          lastX: e.clientX,
          tilt: 0,
          moved: false,
          over: null,
          home: el.getBoundingClientRect(),
          targets,
          frame: 0,
        };
      },
      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        const d = drag.current;
        if (!d || d.pointerId !== e.pointerId) return;
        const dx = e.clientX - d.x0;
        const dy = e.clientY - d.y0;
        if (!d.moved) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
          d.moved = true;
          d.el.classList.add('tile-lifted');
          opts.current.onLift(d.word);
        }
        d.dx = dx;
        d.dy = dy;
        // Lean into the direction of travel, easing back when still.
        const vx = e.clientX - d.lastX;
        d.lastX = e.clientX;
        d.tilt = reducedMotion()
          ? 0
          : Math.max(-8, Math.min(8, d.tilt * 0.75 + vx * 0.5));
        const over = hitTest(d, e.clientX, e.clientY);
        if (over !== d.over) {
          d.over = over;
          opts.current.onHover(over);
        }
        if (!d.frame) {
          d.frame = requestAnimationFrame(() => {
            d.frame = 0;
            if (drag.current === d) d.el.style.transform = liftTransform(d);
          });
        }
      },
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        const d = drag.current;
        if (!d || d.pointerId !== e.pointerId) return;
        drag.current = null;
        if (!d.moved) {
          endLift(d);
          opts.current.onTap(d.word);
          return;
        }
        opts.current.onHover(null);
        if (d.over) {
          // Stays lifted through the flight, so the chain does not clip it.
          if (d.frame) cancelAnimationFrame(d.frame);
          void dropOn(d, d.over, opts.current.onDrop).finally(() => endLift(d));
        } else {
          endLift(d);
          settleHome(d.el, liftTransform(d));
        }
      },
      onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
        const d = drag.current;
        if (!d || d.pointerId !== e.pointerId) return;
        endLift(d);
        drag.current = null;
        opts.current.onHover(null);
        if (d.moved) settleHome(d.el, liftTransform(d));
      },
    }),
    []
  );

  return { bind };
};
