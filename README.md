# Merggit

**A daily word puzzle that lives inside a Reddit post.**

Merge words by what they mean, one link at a time, until you reach the day's target. Everyone gets the same puzzle, and a new one goes up every day at midnight UTC.

▶ **Play today's puzzle on [r/Merggit](https://www.reddit.com/r/Merggit/)**

---

## The idea

Most daily word games are about spelling. We wanted one about meaning: _sky_ and _water_ make _rain_, _rain_ and _sun_ make _rainbow_.

Every puzzle is a short chain. You start with five words and a target, and each correct merge brings you one step closer:

```
SKY + WATER → RAIN
       RAIN + SUN → RAINBOW
            ...
                 → TARGET
```

## How to play

1. **Start the chain.** Merge two of the five given words to make the first link.
2. **Grow it.** Tap a given word, or drag it onto the newest word, to add the next link.
3. **Reach the target** in six links, using no more than nine merges.

Each merge is scored with a square:

| Square | Meaning                                        |
| :----: | ---------------------------------------------- |
|   🟩   | On the chain: a step towards the target        |
|   🟨   | A decoy: a real word, but not on today's path  |
|   ⬜   | Nothing happens: those two words don't combine |

The given words never run out, so the puzzle is about choosing the right word next, not about saving tiles. You have room for three mistakes. When the merges you have left can't finish the chain, the game ends.

When you're done, share your result as a comment on the post:

```
Merggit #1 7/9
🟩🟨🟩🟩🟩🟩🟩
```

## Features

- **A fresh puzzle every day**, posted to the subreddit automatically
- **Streaks and stats** that follow you from day to day
- **One-tap sharing** of your result grid as a comment
- **Community stats**: see how many players solved today's puzzle, and rate it
- **Made for thumbs and mice**: drag and drop, tap to merge, or play with the keyboard
- **Small touches**: sound effects (with a mute button), haptics on phones and reduced-motion support

## Under the hood

Merggit is a [Devvit Web](https://developers.reddit.com/) app.

- **Client:** React 19, Tailwind CSS 4 and Vite. A light splash in the feed, and the full game in the expanded view.
- **Server:** Hono on Reddit's serverless runtime, with Redis for progress, stats and ratings.
- **Fair by design:** the server checks every merge, so the answers never reach the browser.
- **Tested puzzles:** every puzzle is checked by code to be winnable within its merge budget.

```
src/
├── client/   splash (feed) and game (expanded view)
├── server/   API, daily scheduler, game rules and puzzles
└── shared/   types shared by client and server
```

## Running it locally

You'll need Node 22 and a Reddit account connected to [Reddit Developers](https://developers.reddit.com/).

```bash
npm install
npm run login   # connect the Devvit CLI to your Reddit account
npm run dev     # playtest live in your dev subreddit
```

| Command               | What it does                                     |
| --------------------- | ------------------------------------------------ |
| `npm run dev`         | Playtest on Reddit with live reload              |
| `npm run build`       | Build the client and server                      |
| `npm run test:unit`   | Run the tests, including a check of every puzzle |
| `npm run test:types`  | Type-check                                       |
| `npm run lint`        | Lint                                             |
| `npm run gen:puzzles` | Generate new puzzles from the recipe book        |
| `npm run deploy`      | Check and upload a new version                   |

## License

BSD-3-Clause. See [LICENSE](LICENSE).
