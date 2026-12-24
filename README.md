# Śabdaviveka

![Śabdaviveka home hub](docs/home.png)

**शब्दविवेक** is a Sanskrit grammar game and drill app. It keeps the original VerbOrNoun challenge — look at a Devanagari word and decide whether it is a noun or a verb — and rebuilds it as a modern TypeScript study studio.

The first prototype in this repository taught Hindi vocabulary. This upgrade preserves the classification mechanic, keyboard answers, lives, hints, and level climb, and moves the language to Sanskrit with IAST, English glosses, grammar notes, and example sentences.

![Classic round on a phone](docs/classic-mobile.png)

## Features

- Classic, Time Attack, Survival, Daily Challenge, Practice, Review (SM-2), and Sentence modes
- 156 balanced Sanskrit words across six themes: Home, School, Food & body, Travel & nature, Daily life, Abstract & grammar
- Devanagari, IAST transliteration, English glosses, dhātu or gender notes, and example sentences
- XP, player level, streaks, achievements, mastery, and a local leaderboard
- Keyboard (`N` / `V` / `H` / `T` / `P` / `Enter` / `Esc`), large tap targets, and swipe answers
- Light, dark, and manuscript themes, sound controls, Web Speech pronunciation, and reduced-motion support
- Versioned `localStorage` with export and import
- Installable PWA shell with a service worker

## Controls

| Input | Action |
| --- | --- |
| `N` or Noun button or swipe left | Answer noun |
| `V` or Verb button or swipe right | Answer verb |
| `H` | Hint (costs a life in Classic and Sentence) |
| `T` | Toggle IAST |
| `P` | Pronounce the current word |
| `Enter` / Space | Continue after feedback, or flip a practice card |
| `Esc` | Return home |

## Run

```bash
npm install
npm start
```

`npm start` typechecks, builds the client, and serves the app at [http://localhost:3000](http://localhost:3000).

For local development with Vite middleware:

```bash
npm run dev
```

## Quality

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

GitHub Actions runs the same install, lint, typecheck, test, and build sequence.

## Architecture

```
server/           Express API and static hosting
data/words.json   Single source of truth for the lexicon
src/game/         Pure TypeScript rules: session, scoring, SRS, daily seed, storage
src/client/       Browser app, audio, speech, and views
src/styles/       Design tokens, themes, and layout
tests/            Vitest coverage for lexicon, sessions, SRS, daily seed, and saves
```

`GET /api/words` serves the lexicon. `GET /api/words?level=1` filters one theme. The client falls back to `/data/words.json` if the API is unavailable.

## Data format

Each entry includes `id`, `word`, `iast`, `type`, `english`, `level`, `theme`, `hint`, `explanation`, `grammarNote`, `example`, and `image`. Nouns add `gender`. Verbs add `dhatu` and `dhatuIast`. Ambiguous teaching pairs such as भोजनम् / भुङ्क्ते carry an `ambiguityNote`.

## Credits

Made by Alen George. Original classroom prototype: VerbOrNounSans.

## License

ISC
