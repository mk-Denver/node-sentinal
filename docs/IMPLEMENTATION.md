# Implementation guide

This document is the design and build plan for the node defense game. It is written so another agent can continue without this session’s context.

## Open decisions

The owner later asked for a Bitcoin-network theme, a briefing before each level, and a more illustrated playfield. Genre, campaign length, and platform remain working assumptions unless the owner changes them.

| Topic | Current rule | Status |
| --- | --- | --- |
| Theme | Bitcoin network: peer gates, full nodes, ledger core, illustrated threats and defenses | Owner-requested |
| Briefings | Shown before each level; history, mitigation, verified sources, high-level diagram | Owner-requested |
| Genre | Single-player real-time defense with prep between waves | Working assumption |
| Goal | Stop threats from reaching the ledger core | Working assumption |
| Campaign | Ten authored levels, one attack theme each | Working assumption |
| Hints | Disabled until the player fails that level once; then the player may check the hint; stays enabled on retries | Final owner instruction |
| Platforms | Browser, TypeScript | Working assumption |
| Accounts | Nostr identity via NIP-07 or NIP-46; guest play remains available | Owner-requested |
| Progress | Signed Nostr events restore campaign state across devices | Owner-requested |
| Leaderboard | Only verifier-signed replay results count | Owner-requested |
| Anti-cheat | Seeded ranked runs, live move checks, replay scoring, flags, optional WoT and PoW | Owner-requested |
| Rewards | No rewards system; hint use is data only | Owner-deferred |

This project is a game. Do not implement real network scanning, intrusion, exploit steps, or security products. Briefings must stay educational.

### Hint history

Earlier notes were incomplete or later corrected:

1. “A hint when a player …” was cut off.
2. A draft treated inability to finish as an automatic trigger.
3. A later correction said a stuck player could check the hint whenever they wanted.
4. **Final rule:** the hint is disabled at first, enables after the player fails that level, then the player can check it. It stays enabled for that level on retries.

Implement only the final rule.

## Game design

### Fantasy

The player operates a small slice of the Bitcoin network. Peer gates admit traffic, full nodes relay it, and a ledger vault is the core. Threats spawn at entry nodes and travel along links toward the ledger. The player spends credits on defenses placed on full nodes. If too many threats reach the ledger, the level is lost.

Catalog names: Signature Check, Confirm Delay, Hash Watch, Mempool Sweep, Probe Tx, Race Tx, Heavy Block, Masked Miner.

Each level is associated with one attack: double spending, race attacks, Finney attacks, transaction malleability, Sybil attacks, eclipse attacks, selfish mining, 51% attacks, BGP routing attacks, and inflation / invalid-block bugs.

### Player verbs

- Select a level.
- Read the briefing, including history, mitigation, sources, and a diagram.
- Begin the defense.
- Select a defense type.
- Place a defense on a free placeable node, if credits allow.
- Start the next wave.
- Pause or resume.
- Re-open the briefing.
- Restart the level, which shows the briefing again.
- After a fail, check that level’s hint.
- Return to the level list.
- Play as a guest, or sign in with Nostr and sync progress.
- Open the leaderboard and relay list.

Selling and upgrading are later work.

### Resources

- **Credits** buy defenses. Destroying an attacker refunds a small reward.
- **Core HP** drops when an attacker leaks through. At 0, the level is lost.
- One defense per node.

### Loop fantasy

Prep, start wave, watch the graph, place more defenses if credits allow, clear the wave, repeat. After the last wave is clear and no attackers remain, the level is won.

### Difficulty curve

Levels 1–2 teach placement and split paths. Levels 3–4 introduce speed and armor. Levels 5–7 stress routing and economy. Levels 8–9 introduce damage reduction and swarms. Level 10 mixes every unit.

## Architecture

```
src/content  -->  src/core  -->  src/app
   data            rules         canvas + HUD
```

- `src/content` has no game-loop state. It exports catalogs and `LevelDef` objects.
- `src/core` loads a level, advances time, and answers queries. No DOM.
- `src/app` owns the canvas, buttons, animation frame, local persistence, and Nostr screens.
- `src/nostr` owns event schema, scoring, relay I/O, signers, and leaderboard ranking.
- `src/main.ts` mounts the app.

If the theme changes, edit content, briefing diagrams, and UI strings first. Change core only when a rule changes.

Presentation is a first-class part of the game. The playfield is not a set of unlabeled dots: `src/app/sprites.ts` draws gateways, full-node racks, the ledger vault, defenses, and threats. Cables carry animated packets. The HUD, briefing, and end banner share the same visual language.

### Module boundaries

| Module | Responsibility | Must not |
| --- | --- | --- |
| `src/core/types.ts` | Shared data types | Contain behavior |
| `src/core/graph.ts` | Adjacency, pathfinding, positions along a path | Know waves or UI |
| `src/core/catalog.ts` re-export or `src/content/catalog.ts` | Attacker and defense stats | Store match state |
| `src/core/session.ts` | One level attempt: placement, waves, combat, win/loss | Persist hints or draw |
| `src/core/hints.ts` | Per-level hint enablement | Decide UI layout |
| `src/core/validate.ts` | Level data checks | Run combat |
| `src/content/levels/*.ts` | One level each, including briefing data | Import `src/app` |
| `src/app/diagrams.ts` | High-level briefing SVG diagrams | Store history text |
| `src/app/sprites.ts` | Canvas drawings for nodes, defenses, threats | Know combat rules |
| `src/nostr/*` | Event schema, scoring, relays, sign-in, leaderboard | Run combat or invent hint rewards |
| `src/app/*` | Rendering, input, screens | Reimplement combat math |

## Data model

### LevelDef

- `id`, `index`, `name`, `summary`
- `objective`
- `hint` — player-facing text, shown only after unlock and only when the player asks
- `briefing` — educational data shown before the level starts
  - `attackName`, `occurrence`, `occurrenceNote`
  - `history`, `mitigation`
  - `sources[]`: `title`, `url`, `publisher`
  - `diagram`: one of the briefing diagram ids
- `difficulty`
- `startingCredits`, `coreHp`
- `allowedDefenseIds`
- `nodes[]`: `id`, `kind` (`entry` \| `relay` \| `core`), `position`, `placeable`
- `edges[]`: undirected links
- `waves[]`: spawn groups with attacker type, entry, count, interval, delay
- `winCondition`, `lossCondition` — human-readable, mirrored by core rules

### Runtime state

A `GameSession` holds:

- phase: `prep` \| `combat` \| `won` \| `lost`
- credits, core HP, wave index
- placed defenses with cooldown
- live attackers with path progress, HP, and slow timer
- spawn queue for the current wave
- elapsed time

Hint enablement is **not** stored on the session. A retry creates a new session. `HintBook` keeps unlocks across attempts. Campaign progress, including hint unlocks, hint use, attempts, and best runs, is also stored locally and, after sign-in, as Nostr events.

### Catalogs

Attackers: Probe Tx, Race Tx, Heavy Block, Masked Miner.  
Defenses: Signature Check, Confirm Delay, Hash Watch, Mempool Sweep.

Exact numbers live in `src/content/catalog.ts` and may be tuned. Tests should not hard-code balance unless they are balance tests.

## Game loop

1. App loads a level and constructs `GameSession`.
2. `requestAnimationFrame` computes `dt`, clamped to avoid spiral-of-death.
3. If the session is in `combat` and not paused, `session.tick(dt)` runs:
   1. Spawn due attackers.
   2. Move attackers along precomputed paths toward the core.
   3. Defenses acquire the in-range attacker closest to the core and fire when ready.
   4. Apply damage, splash, and slow.
   5. Remove dead attackers and grant rewards.
   6. Attackers that reach the core deal leak damage and disappear.
   7. If core HP is 0, phase becomes `lost`.
   8. If the wave is fully spawned and no attackers remain, either return to `prep` or set `won` after the last wave.
4. App draws the snapshot and updates the HUD.
5. On `lost`, the app records a failure for that level id in `HintBook`. The hint button becomes enabled. The app does not open the hint by itself.
6. On retry, a new session starts. `HintBook` still reports the hint as enabled.

Pathfinding: Dijkstra on undirected edges weighted by Euclidean length. Attackers cache the path from their entry to the core at spawn.

Targeting default: in range, closest to the core.

## Briefing system

Before a level starts, the app shows `level.briefing`. The player must choose **Begin defense**. Retry returns to the same briefing. The in-play Briefing button reopens it.

Rules:

- Briefings are educational. They describe history, concepts, and mitigations.
- They do not include step-by-step attack instructions, exploit code, or tooling.
- They do not contain the unlockable hint.
- If an attack is theoretical, only studied in research, or only a hashrate-concentration scare, `occurrenceNote` must say so.
- Sources must be real pages. Prefer the original paper, Bitcoin Core notes, BIPs, Bitcoin.org alerts, or Bitcoin Optech.
- `validateLevel` requires a briefing, at least two https sources, and a known diagram id.
- Diagrams live in `src/app/diagrams.ts` and are keyed by `briefing.diagram`.

Edit briefing text in the level file. Edit the picture in `diagrams.ts`.

## Hint system

Module: `src/core/hints.ts`.

```ts
class HintBook {
  isEnabled(levelId: string): boolean
  recordFailure(levelId: string): void
  checkHint(level: LevelDef): string | null  // null if still disabled
  enabledLevelIds(): string[]
}
```

Rules:

- New player: every hint disabled.
- `checkHint` returns `null` until that level has been failed.
- First `lost` result for a level calls `recordFailure`.
- Winning a level does not enable its hint.
- Restarting or replaying keeps the unlock.
- Persist unlocks in local progress so a refresh still counts as a retry. After Nostr sign-in, the same unlocks travel with the signed progress event.

UI:

- Hint control is visible but disabled until unlock.
- After unlock, the player must activate the control to read the hint.
- Closing the hint panel does not disable the hint.

Tests must cover: locked at start, still locked after a win, unlocks after one fail, `checkHint` returns the level text after unlock, retry stays unlocked, unlocking level 1 does not unlock level 2.

## Campaign levels

All ten levels are part of the design. Implement them as data. Full briefing text, sources, and diagram ids live in `src/content/levels/level-XX.ts`. Layouts and waves are unchanged from the original campaign.

Shared loss condition unless noted: ledger integrity reaches 0.  
Shared win condition unless noted: every wave is cleared and ledger integrity is above 0.

Coordinates use a 960×540 playfield.

| Level | Name | Attack | Occurrence |
| --- | --- | --- | --- |
| 1 | Double-Spend Watch | Double spending | Foundational design problem |
| 2 | Race Broadcast | Race attack | Studied for zero-confirmation payments |
| 3 | Hidden Block | Finney attack | Described by Hal Finney in 2011 |
| 4 | Mutable TXID | Transaction malleability | Observed on Bitcoin in February 2014 |
| 5 | False Crowd | Sybil attack | Foundational P2P threat; Bitcoin uses proof of work |
| 6 | Isolated Node | Eclipse attack | USENIX 2015 research; Core countermeasures followed |
| 7 | Withheld Work | Selfish mining | 2013 incentive analysis |
| 8 | Majority Hash | 51% attack | White-paper threat; 2014 pool-concentration scare; no successful Bitcoin rewrite |
| 9 | Hijacked Path | BGP routing attack | IEEE S&P 2017 research and measurements |
| 10 | Invalid Ledger | Inflation / invalid-block bugs | 2010 overflow incident; 2018 CVE patched with no known exploit |

### Level 1 — Double-Spend Watch

- **Objective:** Place a Signature Check and survive a single lane.
- **Layout:** Entry West `(80,270)` — Relay Mid `(360,270)` — Core `(820,270)`. Extra placeable Relay North `(360,190)` linked to Mid.
- **Attackers:** 8 Probe Tx from West, one wave.
- **Defenses:** Signature Check.
- **Difficulty:** Tutorial. 120 credits, 6 core HP. An undefended run fails, so the hint can unlock.
- **Hint:** “Place a Signature Check on the middle relay before you start the wave. It can cover the path to the ledger.”

### Level 2 — Race Broadcast

- **Objective:** Defend two entries that merge before the ledger.
- **Layout:** Entry North `(90,120)` and Entry South `(90,420)` both link to Junction `(400,270)`, then Core `(840,270)`. Extra relay `(400,140)`.
- **Defenses:** Signature Check.
- **Hint:** “Both gates feed the same junction. A Signature Check there can cover the two lanes at once.”

### Level 3 — Hidden Block

- **Objective:** Stop Race Tx units on a longer path.
- **Defenses:** Signature Check, Confirm Delay.
- **Hint:** “Race Tx units outrun a lone Signature Check. Put a Confirm Delay on the first bend so later shots can land.”

### Level 4 — Mutable TXID

- **Objective:** Stop Heavy Blocks before they reach the ledger.
- **Defenses:** Signature Check, Hash Watch.
- **Hint:** “Heavy Blocks soak Signature Check fire. Keep a Hash Watch on the node nearest the ledger.”

### Level 5 — False Crowd

- **Objective:** Hold a mesh with three entries.
- **Defenses:** Signature Check, Confirm Delay, Hash Watch.
- **Hint:** “Each wave favors a different entry. Cover the lane that lights up first, then spend leftover credits on the others.”

### Level 6 — Isolated Node

- **Objective:** Keep both approaches open so the ledger is never cut off from honest peers.
- **Defenses:** Signature Check, Confirm Delay, Hash Watch.
- **Hint:** “One Signature Check cannot watch both arms. Split your credits across the west and east approaches.”

### Level 7 — Withheld Work

- **Objective:** Win with too few credits to cover every node.
- **Defenses:** Signature Check, Confirm Delay, Hash Watch.
- **Hint:** “You cannot buy a defense for every node. Spend on the choke where the three paths meet.”

### Level 8 — Majority Hash

- **Objective:** Handle Masked Miners that take reduced damage.
- **Defenses:** Signature Check, Confirm Delay, Hash Watch.
- **Hint:** “Masked Miners take reduced damage. Slow them first, then focus Hash Watch fire.”

### Level 9 — Hijacked Path

- **Objective:** Break up dense transaction packs.
- **Defenses:** All four types, including Mempool Sweep.
- **Hint:** “Swarms bunch up on the long middle edge. A Mempool Sweep there can hit several attackers at once.”

### Level 10 — Invalid Ledger

- **Objective:** Survive the mixed finale.
- **Defenses:** All four types.
- **Hint:** “Save some credits for the last two waves. The Masked Miners and Heavy Blocks arrive after the swarm.”

## Nostr accounts, progress, and leaderboard

Relays store progress and verified results. Ranked scoring uses a verifier service. Guest play still works without it.

### Sign-in

- NIP-07 `window.nostr` is the preferred browser path.
- NIP-46 accepts a `bunker://` URI. The app stores a local client key for the bunker session. That key is not the player's identity key.
- The UI never asks for an nsec.
- Guest play stays available. Local progress can merge after sign-in.

### Relays

Defaults:

- `wss://relay.damus.io`
- `wss://nos.lol`
- `wss://relay.primal.net`
- `wss://relay.nostr.band`

Players can edit the list. `VITE_NOSTR_RELAYS` can override defaults. An empty list stays offline. Relay errors leave local progress intact.

For development, `npm run relay:local` serves `ws://127.0.0.1:7777`. Tests use `MemoryRelay` and must not publish to public relays.

### Events

Progress, kind `30078` (NIP-78):

```json
{
  "kind": 30078,
  "tags": [
    ["d", "node-sentinel:progress:v1"],
    ["t", "node-sentinel"],
    ["client", "node-sentinel"]
  ],
  "content": "{\"schema\":\"node-sentinel.progress.v1\",\"updatedAt\":0,\"levels\":{}}"
}
```

Each `levels[levelId]` record stores `attempts`, `wins`, `losses`, `completed`, `hintUnlocked`, `hintUsed`, and `best`. A best run stores `coreHp`, `coreMaxHp`, `credits`, `elapsedMs`, `hintUsed`, and recomputed `score`.

Verified result, kind `30081` (application-defined addressable kind), signed by the verifier:

```json
{
  "kind": 30081,
  "tags": [
    ["d", "node-sentinel:verified:v1:<player>:<levelId>"],
    ["t", "node-sentinel"],
    ["p", "<player>"]
  ],
  "content": "{\"schema\":\"node-sentinel.verified.v1\",\"player\":\"...\",\"levelId\":\"level-01\",\"seed\":\"...\",\"runId\":\"...\",\"score\":0,\"coreHp\":6,\"coreMaxHp\":6,\"credits\":70,\"elapsedMs\":8000,\"hintUsed\":false,\"inputsHash\":\"...\",\"updatedAt\":0}"
}
```

The leaderboard ignores player-signed kind `30079` standings. Profiles use kind `0`.

Publishes happen after sign-in sync and after a finished attempt or hint check, debounced so the signer is not prompted on every click. The UI tells the player that published events are public.

Two devices merge replaceable snapshots by taking the larger counters, unioning unlocks and hint-use flags, and keeping the better best run. This is not a full attempt log.

### Scoring

For each cleared level:

`400 + 100 × level index + 50 × remaining ledger HP + remaining credits + max(0, 120 − elapsed seconds)`

Campaign score is the sum of those best-run scores. Incomplete levels add 0.

`hintUsed` is recorded and ignored by the score and by rank. Do not add a hint bonus, penalty, badge, or leaderboard effect unless the owner asks.

Leaderboard order: score descending, then levels cleared descending, then pubkey ascending.

### Trust limit

A player signature still only proves authorship of a progress save. Ranked scores are recomputed by the verifier. That stops casual score posts. It does not stop a player who actually performs the inputs, a compromised verifier key, or a modified client that still sends legal moves.

### Verifier

`VERIFIER_SECRET_KEY` is a 32-byte hex key from the environment. Never commit or print it in docs as a real value.

The verifier:

1. Issues a single-use seed bound to the player's pubkey and level after a signed challenge.
2. Receives moves live and checks ticks against server time.
3. Replays the input log through the shared deterministic engine.
4. Publishes a verifier-signed kind `30081` result, or flags the run and keeps it off the board.

Seeds jitter wave delay and interval. A copied tape from another seed should not be assumed to win, while a sound Level 1 defense still clears.

Flags include live-log mismatch, replay failure, inhuman placement gaps, ticks ahead of server time, near-identical tapes across accounts, and web-of-trust failures. Similarity flags apply only to longer tapes, so a short shared opening such as Level 1's single placement is not treated as copied bot play. Maintainers read `GET /flags` or `data/flags.json`.

Optional `WOT_MODE` values: `allowlist`, `trust-root` (player follows the root), `follows-root` (root follows the player). Optional `POW_DIFFICULTY` requires NIP-13 bits on the start auth event.

Run locally with `npm run relay:local` and `npm run verifier`. Point the game at `VITE_VERIFIER_URL` and `VITE_VERIFIER_PUBKEYS`. Deploy the verifier as a Node 22 process with those environment variables and a private flags endpoint.

If the verifier is down, the game marks the run unverified and leaves ranked rows unchanged.

There is no rewards system. Real-money rewards would still need caps and review.

## Milestone plan

### M0 — Scaffold and docs

Tasks:

- Vite, TypeScript, ESLint, Vitest, scripts.
- README, AGENTS.md, this guide.

Acceptance:

- `npm run check` passes.
- A new agent can find run instructions and the open decisions.

### M1 — Core simulation

Tasks:

- Graph pathfinding, session tick, placement, waves, win/loss.
- Catalogs and level validation.
- HintBook with the final unlock rule.
- Unit tests for pathing, combat, win/loss, level data, and hints.

Acceptance:

- Tests prove an attacker can walk from entry to core.
- Tests prove a defense can destroy an attacker.
- Tests prove leak damage can lose a level and clearing waves can win.
- Tests prove the hint rule.

### M2 — Playable browser loop

Tasks:

- Level select, briefing, illustrated canvas, placement, wave start, pause, restart.
- Hint button disabled until fail, then player-checked.
- Persist hint unlocks.

Acceptance:

- A player can finish Level 1 with mouse and buttons.
- After a fail, the hint can be opened. It does not open itself.
- Retry keeps the hint available.

### M3 — Full campaign data

Tasks:

- All ten level files match this guide.
- Validation test loads every level.

Acceptance:

- Each level has a path from every used entry to the core.
- Each level has a non-empty hint.
- Level select lists all implemented levels.

### M4 — Balance and comfort

Tasks:

- Tune numbers by playing.
- Optional: sell, upgrade, keyboard shortcuts, simple audio.

Acceptance:

- Levels 1–3 are winnable without a hint.
- Later levels are winnable after a fail and a checked hint, with reasonable play.

### M5 — Owner review

Tasks:

- Theme, briefings, and illustrated presentation are in place. Campaign length and hint copy can still be tuned.
- Do not publish unless asked.

Acceptance:

- Open decisions table is updated from owner answers.

## Testing strategy

- Unit-test `src/core` in Node.
- Validate every level file: unique node ids, edges point at real nodes, exactly one core, at least one entry, every wave entry can reach the core, allowed defenses exist, hint is non-empty, briefing is complete, sources use https.
- Unit-test Nostr schema, scoring, merge, restore, and leaderboard ranking with `MemoryRelay` and `LocalSigner`.
- Keep UI tests optional. Browser play is required for placement, hint controls, sign-in, profile, and leaderboard.
- Do not snapshot canvas pixels.
- Do not publish test events to public relays.

## Next agent start

Follow [AGENTS.md](../AGENTS.md). If the playable loop is unfinished, implement M1 then M2 before adding extras. Keep the Nostr schema in this document aligned with `src/nostr`.
