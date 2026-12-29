# Node Defense

A browser strategy game in TypeScript. The player operates Bitcoin full nodes and defends a ledger core from waves of network threats.

This is a game only. It does not scan networks, run attacks, or provide security tooling. Briefings teach history, concepts, and mitigations.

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
ASSETS.md                Art credits: original canvas and SVG drawing
src/core/                Pure simulation: graph, combat, waves, hints
src/content/             Catalogs and level data, including briefings
src/app/                 Browser UI, canvas rendering, briefing diagrams
src/main.ts              App entry
tests/                   Core logic tests
```

`src/core` must stay free of DOM APIs so the same rules can be tested in Node and reused if the presentation layer changes.

## Current status

The campaign is playable: ten Bitcoin-themed levels, a briefing before each watch, illustrated nodes and threats, placement, waves, win/loss, and the fail-to-unlock hint rule. See [AGENTS.md](AGENTS.md) for what is done, what remains, and where to start next. The detailed design lives in [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md).

## Confirmed rules

1. **Theme.** The player defends a Bitcoin-network graph: peer gates, full nodes, and a ledger core.
2. **Briefings.** Each level starts with a short history of one attack, how it was mitigated, source links, and a high-level diagram.
3. **Hints.** A level’s hint starts disabled. It becomes available after the player fails that level once. After that, the player can check the hint whenever they want, including on retries. The hint is never shown automatically. Briefings are not hints.

Do not publish or deploy this project unless the owner asks.
