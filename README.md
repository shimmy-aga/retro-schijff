# retro-schijf 👶

A retro-styled Next.js app for the arrival of baby Schijff (due 28 Jan 2027). Features a live countdown, pari-mutuel betting on birth details, mini-games, wishes, cravings, voting, and a scoreboard.

## Features

- **Countdown** to the due date
- **Betting (Gokken)** — pari-mutuel pool betting on birth date, weight, length, name, hair/eye color
- **Mini-games** — Deadlift, Evolutie (Pokémon rhythm race), Shooter
- **Wishes & cravings** — guestbook-style messages and craving counter
- **Voting** — meals & Pokémon
- **Scoreboard** — mini-game high scores
- **Admin panel** — resolve bets, manage config

## Tech stack

- Next.js 16 (App Router) · React 19 · TypeScript
- Tailwind CSS 4 · next-themes
- File-based JSON store (`data/db.json`)
- Docker + Traefik (production)

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Lint |
| `npm test` | Odds unit tests |

## Image checks

The `image` workflow's `build` check runs on PRs, merge queue commits and `main`. It runs the odds unit tests, then boots the final image by digest. Chromium opens Deadlift from the home page, plays a round, saves a positive score, and verifies the exact saved record in the scoreboard and API. The check replaces the container with a new one using the same disposable `/app/data` volume, then opens and reloads the game in a fresh browser to verify the score survived. A successful `main` run hands the tested digest to a separate publishing job.

Run the journey locally with Docker and Node 22.

```bash
npm ci
npx --no-install playwright install chromium --only-shell
docker build -t retro-journey:local .
bash tests/verify-image.sh retro-journey:local
```

The script creates and removes its own volume and binds the test container to a loopback port.

## Configuration

Runtime config lives in `data/db.json`. Key fields:

- `dueDate` — ISO date of expected birth
- `houseBankroll` — starting bankroll (legacy, unused in pooled mode)
- `mealOptions` / `pokemonOptions` — voting choices
- `votingEnabled`, `snackCount`, `nameCandidates`

## Deployment

Deployed by the Optidigi infra repo (hostname, data path and secrets live there, not here). Data is the JSON
store in `/app/data` inside the container. Releases: see below.

### Environment

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `production` | Runtime mode |
| `PORT` | `3000` | Listen port |
| `HOSTNAME` | `0.0.0.0` | Bind address |

## Project structure

```
src/
  app/          # Next.js routes (pages + API)
  components/   # Retro UI components
  lib/          # odds, store, data client
tests/          # odds, browser journey, disposable image checks
data/           # runtime JSON store (gitignored)
```

## License

Private — © Schijff family.

## Releases

Merge to `main` and CI tests and builds the image. **Actions → release** (or, for a new release, a `v*` tag) puts it in production,
normally within about 10 minutes. To roll back, run it again with an older `commit`.
On weekdays a single merged Renovate lockfile update is released by itself; a rollback pauses that until you release current `main`.
[Releases, deploys and rollback](https://github.com/optidigi/infra#release-channels)
