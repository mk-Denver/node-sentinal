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

Update this section if you land more work. After the scaffold session, expect:

- Runnable Vite + TypeScript project with lint, typecheck, test, and build scripts.
- README, this handoff, and a full implementation guide.
- Documented 10-level campaign, including each level’s hint.
- Level data files and a loader.
- Hint unlock state: disabled until first fail, then player-checked, persisted for retries.
- A minimal playable loop if the previous session finished it: place defenses, run waves, win or lose, check an unlocked hint.

If `src/app` still shows only a boot placeholder, the playable loop is not done yet. Start there after confirming `npm run check` passes.

## What remains

Work in this order unless the owner changes priorities:

1. Confirm `npm install` and `npm run check` succeed.
2. If the playable loop is missing or incomplete, finish `src/core/session.ts`, `src/app`, and tests.
3. Play every implemented level in the browser. Fix pathing, placement, win/loss, and hint unlock bugs.
4. If any of the 10 documented levels is still a stub, add its data file and a validation test. Do not invent a new campaign without updating the guide.
5. Only after the campaign is playable: selling defenses, upgrades, audio, a title screen, and balance passes.
6. Leave theme, art direction, and hint wording easy to change. Ask the owner before locking fiction.

## Where to start

1. Read `docs/IMPLEMENTATION.md`, especially Open decisions, Hint system, and Campaign levels.
2. Run `npm install` and `npm run check`.
3. Open `src/content/levels/index.ts` and `src/core/hints.ts`.
4. If the game is not playable, start at `src/core/session.ts` and `src/main.ts`.
5. If the game is playable, start the dev server and play Level 1, fail it, confirm the hint button enables, retry, and confirm the hint stays available.

## Commands

```bash
npm install
npm run dev
npm run check
```
