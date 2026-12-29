# Node Defense

A browser strategy game scaffold in TypeScript. The player protects a network of nodes from waves of attackers.

This repository is a starting point for other agents and contributors. The owner described the project only as “a game on nodes and defending” and “the node defending game.” The current design treats that as a single-player defense game on a graph of nodes. That reading is an **open decision** and can be changed without rewriting the whole project if content stays in data files.

This is a game only. It does not scan networks, run attacks, or provide security tooling.

## How to run

Requirements: Node.js 22 or newer, npm.

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually `http://localhost:5173`).

Other scripts:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run check    # lint, typecheck, test, and build
npm run preview  # serve the production build
```

## Project layout

```
docs/IMPLEMENTATION.md   Game design, architecture, every level, milestones
AGENTS.md                Handoff notes for the next agent
src/core/                Pure simulation: graph, combat, waves, hints
src/content/             Catalogs and level data
src/app/                 Browser UI, canvas rendering, input
src/main.ts              App entry
tests/                   Core logic tests
```

`src/core` must stay free of DOM APIs so the same rules can be tested in Node and reused if the presentation layer changes.

## Current status

The scaffold is playable: ten campaign levels, placement, waves, win/loss, and the fail-to-unlock hint rule. See [AGENTS.md](AGENTS.md) for what is done, what remains, and where to start next. The detailed design, including every campaign level and its hint, lives in [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md).

## Open decisions

These are assumptions, not owner-confirmed rules:

1. **Theme.** Nodes are stations on a fictional network. Attackers are game units moving along links. The owner may replace this fiction.
2. **Genre.** Real-time defense with a prep pause between waves.
3. **Campaign.** Ten levels of rising difficulty.
4. **Hints.** A level’s hint starts disabled. It becomes available after the player fails that level once. After that, the player can check the hint whenever they want, including on retries. The hint is never shown automatically.

Do not publish or deploy this project unless the owner asks.
