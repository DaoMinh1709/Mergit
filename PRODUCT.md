# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Reddit users who open a Merggit post in a subreddit and play the daily puzzle in a few minutes. They play on phones in the Reddit app and on desktop reddit.com about equally, so both touch and mouse are first-class.

## Product Purpose

Merggit is a daily word-merge puzzle that runs inside a Reddit post (Devvit web app). Each day every player gets the same puzzle: five given words and a target word. Merging two words by meaning makes a new word; a chain of six correct merges reaches the target. Success is a puzzle that takes about ten minutes, can be solved by reasoning about meaning, and can still be lost.

## Positioning

The puzzle is a chain: each correct merge feeds the next, from two given words to the target. Given words never run out; made words are used up when merged. Decoy merges make a real word that is off today's path.

## Operating Context

- Runs in an iframe inside a Reddit post: an inline splash in the feed, and an expanded game view.
- One puzzle per day for everyone, changing at midnight UTC. Progress is saved per user on the server (Redis).
- Players share results on Reddit as a Wordle-style emoji grid (🟩 path merge, 🟨 decoy, ⬜ no reaction).

## Capabilities and Constraints

- 30 hand-written puzzles: 5 given words, 6 merges deep, 9 merges allowed (3 mistakes).
- Merge outcomes: path (the chain advances), off (a decoy word, board unchanged), none (nothing happens). Every merge attempt uses one merge; repeating a pair is refused.
- Recipes stay on the server; the client only learns a merge's result after trying it.
- Interface copy is English; puzzle words are English.
- Devvit web limits: no `window.alert`, use Devvit toasts and forms; no inline scripts in HTML.

## Brand Commitments

- Name: Merggit.
- Reddit orange stays as the accent colour.
- The interaction is drag a word onto another to merge, with tap-two-words and keyboard as equal fallbacks.
- Synthesized sound effects with a mute toggle, haptic buzz, and merge feedback motion stay part of the experience.
- The end-of-game emoji share grid stays.

## Evidence on Hand

- Puzzle content: `src/server/core/puzzles.ts`.
- No player counts, testimonials or press exist; none may be invented.

## Product Principles

1. Meaning is the mechanic: every correct step should be explainable in a sentence.
2. Ten minutes, losable: hard enough to fail, fair enough to solve by reasoning.
3. The chain is the story: progress reads as one line from the given words to the target.
4. Equal on thumb and mouse.

## Accessibility & Inclusion

Keyboard play and reduced-motion support are required; sound is optional and never carries information on its own.
