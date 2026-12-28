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

The `image` run summary reports the source commit and qualified manifest digest. The `qualified-image-<commit>` artifact records the same identity for release verification.

Successful `main` builds publish `sha-<commit>`, and the current head updates `:main`.
Production follows `:stable`. Use **Actions → release** or a `v*` tag to select
a built commit. The release action also takes an older eligible commit for rollback.
[Infra release guide](https://github.com/optidigi/infra#release-channels)

### On-demand staging

[Infra #129](https://github.com/optidigi/infra/pull/129) retires permanent staging
once the approved incremental sync removes the old Compose project. Check
`bin/status`, `last-sync.json` and the host's running and stopped Compose inventory
to confirm the cutover. [Infra rollout guide](https://github.com/optidigi/infra/blob/main/docs/staging-rollout.md)

In [Infra → Actions → Staging](https://github.com/optidigi/infra/actions/workflows/staging.yml),
dispatch **Start** on `main` for `retro-schijff` with a full qualified commit SHA.
A blank candidate resolves the latest qualified build once. Leave the session
field blank. The lifetime defaults to four hours, with a 24-hour maximum.
Start and Stop each need separate host approval. From the installed
`/opt/staging-pilot` directory on the host, run `python3 -B -m staging.approve status`
as root. Check for `ready` and confirm the session matches the Start run ID
and has the expected UTC expiry. Dispatch **Stop** with that session ID to end
early, then verify removal in the host journal.
[Pilot operator guide](https://github.com/optidigi/infra/blob/main/docs/staging-pilot.md)

Use the approved private SSH preview for browser testing and synthetic scores
and wishes. The single shared slot is disposable. Data disappears on stop
or expiry, and the session stays on the selected digest until it ends.

### Deployment approval

After the [infra host approval switch](https://github.com/optidigi/infra/blob/main/docs/host-approval.md),
publishing a channel proposes an update. An operator approves the exact infra revision
before the server deploys it. Verify the running digest and the live application.
From outside the host, run `bin/verify-live retro-schijff` from the infra checkout.
Use the release action on main for rollback to a commit with a valid receipt.
For historical or expired receipts, freeze tracking and recover the recorded
last-good pins through a reviewed infra change. Never rerun an old release workflow.
Releasing an older commit sets the release-hold tag. A manual release of current main clears it and allows scheduled updates to resume.

At 09:00 UTC on weekdays, automatic promotion requires one signed, merged Renovate change to `package-lock.json` directly above stable, successful checks and no rollback hold. Other updates need a manual release.
