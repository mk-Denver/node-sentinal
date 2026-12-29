# Node Defense

A browser strategy game in TypeScript. The player operates Bitcoin full nodes and defends a ledger core from waves of network threats. Accounts, campaign progress, and the leaderboard use Nostr.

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
src/nostr/               Event schema, scoring, signers, relays, leaderboard
src/main.ts              App entry
tests/                   Core logic and Nostr tests
scripts/local-relay.mjs  In-memory relay for local development
```

`src/core` must stay free of DOM APIs so the same rules can be tested in Node and reused if the presentation layer changes.

## Current status

The campaign is playable: ten Bitcoin-themed levels, a briefing before each watch, illustrated nodes and threats, placement, waves, win/loss, and the fail-to-unlock hint rule. Players can stay guests or sign in with a Nostr identity. See [AGENTS.md](AGENTS.md) for what is done, what remains, and where to start next. The detailed design lives in [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md).

## Nostr accounts and progress

Sign in with a NIP-07 browser extension or a NIP-46 `bunker://` URI. The game never asks for an nsec private key.

The game stays playable offline or as a guest. Local progress can be synced after sign-in. Published campaign events are public.

Default relays:

- `wss://relay.damus.io`
- `wss://nos.lol`
- `wss://relay.primal.net`
- `wss://relay.nostr.band`

Change the list on the Relays screen, or set `VITE_NOSTR_RELAYS` to a comma-separated list. An empty list keeps the client offline.

### Event schema

Progress save, NIP-78 application data:

- kind `30078`
- `d` = `node-sentinel:progress:v1`
- `t` = `node-sentinel`
- `client` = `node-sentinel`
- content JSON `schema`: `node-sentinel.progress.v1`
- `levels[levelId]`: `attempts`, `wins`, `losses`, `completed`, `hintUnlocked`, `hintUsed`, `best` (`coreHp`, `coreMaxHp`, `credits`, `elapsedMs`, `hintUsed`, `score`)

Public standing, application-defined addressable kind:

- kind `30079`
- `d` = `node-sentinel:standing:v1`
- same `t` and `client` tags
- content JSON `schema`: `node-sentinel.standing.v1`
- fields: `score`, `levelsCompleted`, `hintsUsed`, `attempts`, `updatedAt`

Profiles are standard kind `0` metadata.

NIP-78 asks relays to hide kind `30078` from everyone except the author, so the public leaderboard reads kind `30079`.

### Scoring and trust

A cleared watch scores `400 + 100 × level index + 50 × remaining ledger HP + remaining credits + max(0, 120 − elapsed seconds)`. Incomplete watches add 0. The campaign score is the sum of those best-run scores.

Hint use is stored as a plain field. It does not add a bonus, penalty, badge, or rank change.

The leaderboard ranks by score, then levels cleared, then pubkey. Clients verify signatures, schema, and plausible bounds. A signature proves who published a result. It does not prove the run was honest.

### Local relay

```bash
npm run relay:local
```

Then point the Relays screen at `ws://127.0.0.1:7777`. Tests use an in-memory fake relay and never publish to public relays.

## Confirmed rules

1. **Theme.** The player defends a Bitcoin-network graph: peer gates, full nodes, and a ledger core.
2. **Briefings.** Each level starts with a short history of one attack, how it was mitigated, source links, and a high-level diagram.
3. **Hints.** A level’s hint starts disabled. It becomes available after the player fails that level once. After that, the player can check the hint whenever they want, including on retries. The hint is never shown automatically. Briefings are not hints.
4. **Nostr.** Accounts are Nostr identities. Campaign progress and standings are signed events. Guest play stays local until the player signs in.

Do not publish or deploy this project unless the owner asks.
