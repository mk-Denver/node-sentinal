# Agent handoff

This file is the pickup guide for the next coding agent. Read it first, then [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md), then [README.md](README.md).

## What this project is

A TypeScript browser game scaffold. Working assumption: the player defends a graph of nodes from waves of attackers. The owner has not confirmed the theme, fiction, or final rules. Keep simulation, content, and presentation separate so those decisions can change.

This is a game only. Do not add network scanning, exploit code, packet capture, or other security tooling.

Do not publish or deploy unless the owner asks.

## Conventions

- Language: TypeScript, strict mode.
- Runtime: Node 22+, npm, Vite, Vitest, ESLint.
- Core logic lives in `src/core` and must not import DOM, canvas, or `window`.
- Level layouts, waves, allowed defenses, and hint text live in `src/content/levels` as data.
- Unit stats live in `src/content/catalog.ts`.
- Browser UI lives in `src/app`.
- Tests live in `tests/` and target core logic.
- Prefer small modules and explicit types over a game engine.
- Keep hint rules in `src/core/hints.ts`. Do not auto-display hint text.
- Run `npm run check` before considering a change finished.
- Do not commit secrets. There is no backend.

## Hint rule (owner-confirmed)

Each level has one hint.

1. The hint starts **disabled**.
2. It becomes **enabled** the first time the player fails that level.
3. After it is enabled, the player can **check it themselves**. The game does not pop the hint up on its own.
4. The hint stays enabled for that level on retries.
5. Failing one level does not enable another level’s hint.

Do not restore the earlier draft ideas (always-on hints, automatic struggle triggers, or requiring several failed attempts). Those were superseded.

## What is done

- Runnable Vite + TypeScript project with lint, typecheck, test, and build scripts.
- README, this handoff, and a full implementation guide.
- Documented 10-level campaign, including each level’s hint.
- All ten level data files, catalogs, and a validating loader.
- Core session: placement, pathing, waves, combat, win/loss.
- Hint unlock state: disabled until first fail, then player-checked, persisted for retries.
- Playable browser loop: level select, canvas, HUD, pause, retry, hint button.
- Tests for pathfinding, session outcomes, level validation, and hint rules.

## What remains

Work in this order unless the owner changes priorities:

1. Confirm `npm install` and `npm run check` succeed.
2. Play every level in the browser. Balance is a first pass; later levels may be too hard or too easy.
3. Selling defenses, upgrades, audio, a title screen, and a campaign lock are still open.
4. Leave theme, art direction, and hint wording easy to change. Ask the owner before locking fiction.
5. Do not add automatic hint popups or extra fail thresholds unless the owner asks.

## Where to start

1. Read `docs/IMPLEMENTATION.md`, especially Open decisions, Hint system, and Campaign levels.
2. Run `npm install` and `npm run check`.
3. Open `src/content/levels/index.ts` and `src/core/hints.ts`.
4. Start the dev server and play Level 1. Fail it, confirm the hint button enables, check the hint, retry, and confirm the hint stays available.
5. Then play Levels 2–10 and tune `src/content/catalog.ts` or the level files if a layout cannot be won.

## Commands

```bash
npm install
npm run dev
npm run check
```
