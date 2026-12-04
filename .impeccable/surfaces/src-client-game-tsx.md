---
version: 1
slug: "src-client-game-tsx"
primary_target: "src/client/game.tsx"
related_targets: ["src/client/components/DailyBoard.tsx"]
---

# Daily puzzle screen (game view)

Scope: the expanded game view of the daily puzzle, `src/client/game.tsx` and its components. Visitor mode: Operate (the player solves today's puzzle).

Audience and job: Reddit players on phones and desktop, about ten minutes, once a day. Task: merge words by meaning, six correct merges from the given words to the target, within nine merges. Content: today's puzzle (5 given words, target, history of merges). Constraints: touch and mouse equal, keyboard path, reduced motion, sound optional, English copy, orange stays the accent, emoji share grid stays.

## Direction contract

THESIS: The puzzle is drawn as the chain it is. A vertical chain of six links runs from the given words down to the target, filled in merge by merge; the newest link is the live word you drag onto. It refuses the default word-game board of loose tiles in a grid with a log underneath.

OWN-WORLD: Newspaper puzzle page (NYT Games register, user-pinned): white page under a hairline title bar, Libre Franklin, beige word tiles in bold caps, Wordle green/yellow/grey for merge outcomes, Connections-style "Mistakes remaining" dots. Dark theme uses the same roles on near-black. Reddit orange marks only the target.

STORY: The player sees the target and how far the chain still has to go, drags a given word onto the live link (or tap two words), watches the chain grow a link or shrug off a miss, and at the end copies the emoji grid to share.

FIRST VIEWPORT: Title bar (Merggit, puzzle number and date, sound). One line: "Link words to make RAINBOW." Then the chain, centred: the first pair (? + ?), joints labelled with the word each merge added, green tiles for found words, dashed tiles for links still to find, the target last in orange. Below: feedback line with its outcome square, the five given words as tiles, and mistakes remaining. Everything fits one Reddit post viewport, no scrolling.

FORM: pinned by the user, no roll. seed: none (pinned): "thiết kế nó như 1 chuỗi", "thiết kế sao cho dễ hiểu giống các game của new york time", "Làm rõ kia là số mạng còn lại".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Memorable moment: the chain gaining a link, the new word dropping into its slot and the joint lighting orange.

Open decisions: none.
