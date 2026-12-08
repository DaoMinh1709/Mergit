# Merggit

A daily word puzzle that runs inside a Reddit post. Merge words by meaning, link by link, until you make today's target.

## How to play

Every day everyone gets the same puzzle: five given words and a target word.

1. Merge two given words to make the first link, for example SKY + WATER = RAIN.
2. Add one given word at a time to the newest word: tap it, or drag it on.
3. Reach the target in six links, within nine merges.

Every merge gets a square, like Wordle:

- 🟩 on the chain: a step towards the target
- 🟨 decoy: a real word, but not on today's path (the merge is spent)
- ⬜ nothing happens

Given words never run out. The game ends early once the merges left can't finish the chain.

## Features

- A new puzzle post every day at midnight UTC
- Splash in the feed with your streak and today's solve rate
- Share your emoji grid as a comment on the post
- Streaks, stats and 1–5 star puzzle ratings
- Drag and drop on touch and mouse, keyboard play, sound, haptics and reduced-motion support

## Built with

- [Devvit Web](https://developers.reddit.com/): Reddit's developer platform
- [React 19](https://react.dev/) and [Tailwind CSS 4](https://tailwindcss.com/) for the client, built with [Vite](https://vite.dev/)
- [Hono](https://hono.dev/) and Redis for the server
- TypeScript throughout

## Project layout

- `src/client`: the splash (`splash.html`, in the feed) and the game (`game.html`, expanded view)
- `src/server`: the API, menu items, forms, the daily scheduler and the game rules (`core/`)
- `src/shared`: the API types shared by client and server

The server checks every merge. Recipes never reach the browser.

## Development

You need Node 22 and a Reddit account connected to Reddit Developers.

- `npm run login`: log the CLI into Reddit
- `npm run dev`: playtest live on Reddit in the dev subreddit
- `npm run build`: build the client and server
- `npm run test:unit`: run the unit tests, including a check that every puzzle can be won
- `npm run test:types`: type-check
- `npm run lint`: lint
- `npm run gen:puzzles`: generate puzzles from the recipe book
- `npm run deploy`: type-check, lint and upload a new version

## License

BSD-3-Clause. See [LICENSE](LICENSE).
