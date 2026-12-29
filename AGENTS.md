# Agent handoff

This file is the pickup guide for the next coding agent. Read it first, then [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md), then [README.md](README.md).

## What this project is

A TypeScript browser game. The player defends a Bitcoin-network graph of full nodes from waves of illustrated threats. Each campaign level is tied to one attack the Bitcoin network has faced or that researchers have studied.

This is a game only. Do not add network scanning, exploit code, packet capture, attack procedures, or other security tooling. Briefings must stay educational: history, concepts, mitigations, and verified sources.

Do not publish or deploy unless the owner asks.

## Conventions

- Language: TypeScript, strict mode.
- Runtime: Node 22+, npm, Vite, Vitest, ESLint.
- Core logic lives in `src/core` and must not import DOM, canvas, or `window`.
- Level layouts, waves, allowed defenses, hint text, and **briefings** live in `src/content/levels` as data.
- Unit stats and Bitcoin-themed names live in `src/content/catalog.ts`.
- Browser UI lives in `src/app`. Canvas sprites are in `src/app/sprites.ts` and `src/app/render.ts`. Briefing diagrams are in `src/app/diagrams.ts`.
- Nostr schema, scoring, signers, relays, and leaderboard live in `src/nostr`. Do not import DOM from those modules except `identity.ts`.
- Replay, seeds, and the verifier live in `src/core` and `src/verifier`. Client and verifier must share the same tick, seed, and replay code.
- Tests live in `tests/` and target core logic, Nostr rules, and anti-cheat. Use the fake relay and local signer. Do not publish test events to public relays.
- Prefer small modules and explicit types over a game engine.
- Keep hint rules in `src/core/hints.ts`. Do not auto-display hint text.
- Keep briefing copy in the level files so another agent can edit history, mitigation, and sources without touching combat code.
- Use only real, verified sources in briefings. Prefer the original paper, Bitcoin Core documentation and release notes, BIPs, or Bitcoin Optech. If an attack is theoretical, only researched, or only a concentration scare, say so in `occurrence` and `occurrenceNote`.
- Run `npm run check` before considering a change finished.
- Do not commit secrets. The verifier signing key comes only from `VERIFIER_SECRET_KEY`.
- Art is original canvas/SVG drawing. See [ASSETS.md](ASSETS.md).

## Hint rule (owner-confirmed)

Each level has one hint.

1. The hint starts **disabled**.
2. It becomes **enabled** the first time the player fails that level.
3. After it is enabled, the player can **check it themselves**. The game does not pop the hint up on its own.
4. The hint stays enabled for that level on retries.
5. Failing one level does not enable another level’s hint.

Do not restore the earlier draft ideas (always-on hints, automatic struggle triggers, or requiring several failed attempts). Those were superseded.

The pre-level briefing is **not** a hint. It is shown before play and does not contain the unlockable hint text.

## Nostr rules

- Sign in with NIP-07 or NIP-46. Never ask for or store an nsec.
- Persist campaign data as signed events. Schema, relays, and scoring live in `docs/IMPLEMENTATION.md`.
- Record `hintUsed` as data only. Do not add a hint-based bonus, penalty, badge, or leaderboard effect unless the owner asks.
- Keep guest and offline play working. Sync after sign-in. Handle relay failure without wiping local progress.
- Tell the player that published events are public. Batch publishes so signers are not prompted on every click.
- Ranked results require the verifier. If it is absent or down, play continues and is marked unverified.
- The leaderboard counts only verifier-signed kind `30081` events. Ignore player-posted scores.
- Flag suspicious runs, keep them off the public board, and record a review reason.
- Do not add a rewards system or hint-based rewards. Real-money rewards would still need caps and review.
- Relays stay configurable. The verifier is the ranked-run service.

## Briefing rule

Before each level starts, including retries from the campaign or the Retry button, show that level’s briefing.

Each briefing must include:

- the attack name
- whether it was foundational, observed on Bitcoin, a described risk, research, theoretical, a concentration scare, or a patched bug
- a short history
- how it was overcome or mitigated
- links to primary sources
- a high-level diagram of the attack and its mitigation

Do not invent incidents, dates, or citations.

## What is done

- Runnable Vite + TypeScript project with lint, typecheck, test, and build scripts.
- README, this handoff, and a full implementation guide.
- Bitcoin-network theme, illustrated playfield, HUD, briefing, and end screens.
- Documented 10-level campaign, including each level’s attack, briefing, and hint.
- All ten level data files, catalogs, and a validating loader.
- Core session: placement, pathing, waves, combat, win/loss.
- Hint unlock state: disabled until first fail, then player-checked, persisted for retries.
- Playable browser loop: level select, briefing, canvas, HUD, pause, retry, hint button.
- Nostr sign-in, public profile, local-plus-relay progress, and a verifier-backed leaderboard.
- Deterministic replay, seeded ranked runs, live move checks, and reviewable flags.
- Tests for pathfinding, session outcomes, level validation, briefing data, hint rules, Nostr schema/sync, and anti-cheat.

## What remains

Work in this order unless the owner changes priorities:

1. Confirm `npm install` and `npm run check` succeed.
2. Play every level in the browser. Balance is a first pass; later levels may be too hard or too easy.
3. Selling defenses, upgrades, audio, and a campaign lock are still open.
4. Hint-based scoring or rewards stay out unless the owner asks. Real-money rewards would still need caps and review.
5. Keep briefing sources current if a cited page moves. Do not replace a primary source with an unsourced summary.
6. Do not add automatic hint popups or extra fail thresholds unless the owner asks.

## Where to start

1. Read `docs/IMPLEMENTATION.md`, especially Theme, Briefings, Hint system, Nostr, and Campaign levels.
2. Run `npm install` and `npm run check`.
3. Open `src/content/levels/index.ts`, one level file, `src/core/hints.ts`, and `src/nostr/schema.ts`.
4. Start the dev server, open Level 1, read the briefing, fail the level, confirm the hint button enables, check the hint, retry, and confirm the hint stays available.
5. Confirm guest play still works. Open Sign in and confirm the game never asks for an nsec. For ranked work, run `npm run relay:local` and `npm run verifier` with `VERIFIER_SECRET_KEY` set, then point the game at the local relay and verifier.
6. Then play Levels 2–10 and tune `src/content/catalog.ts` or the level files if a layout cannot be won.

## Commands

```bash
npm install
npm run dev
npm run check
npm run relay:local
npm run verifier
```
