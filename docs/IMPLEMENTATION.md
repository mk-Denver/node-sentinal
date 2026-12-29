# Implementation guide

This document is the design and build plan for the node defense game. It is written so another agent can continue without this session’s context.

## Open decisions

The owner described the project only as “a game on nodes and defending” and “the node defending game.” The following readings are **assumptions**. Record any owner change here and keep the new rule in data or a small module.

| Topic | Current assumption | Why it is open |
| --- | --- | --- |
| Theme | Fictional stations on a node graph, defended from waves of game attackers | The owner did not name a setting |
| Genre | Single-player real-time defense with prep between waves | “Defending” could also mean turn-based or puzzle play |
| Goal | Stop attackers from reaching a core node | Other goals are possible, such as keeping every node online |
| Campaign | Ten authored levels | Length was not specified |
| Hints | Disabled until the player fails that level once; then the player may check the hint; stays enabled on retries | Final owner instruction after earlier incomplete drafts |
| Platforms | Browser, TypeScript | Owner also works in Rust; a later native port is possible if core stays pure |

This project is a game. Do not implement real network scanning, intrusion, or security products.

### Hint history

Earlier notes were incomplete or later corrected:

1. “A hint when a player …” was cut off.
2. A draft treated inability to finish as an automatic trigger.
3. A later correction said a stuck player could check the hint whenever they wanted.
4. **Final rule:** the hint is disabled at first, enables after the player fails that level, then the player can check it. It stays enabled for that level on retries.

Implement only the final rule.

## Game design

### Fantasy

The player is the operator of a small network. Attackers spawn at entry nodes and travel along links toward a core. The player spends credits on defenses placed on nodes. If too many attackers reach the core, the level is lost.

Names in this scaffold are placeholders: Pulse Turret, Slow Beacon, Heavy Cannon, Burst Node, Scout, Sprinter, Brute, Shielded.

### Player verbs

- Select a level.
- Select a defense type.
- Place a defense on a free placeable node, if credits allow.
- Start the next wave.
- Pause or resume.
- Restart the level.
- After a fail, check that level’s hint.
- Return to the level list.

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
- `src/app` owns the canvas, buttons, animation frame, and persistence of hint unlocks.
- `src/main.ts` mounts the app.

If the theme changes, edit content and UI strings first. Change core only when a rule changes.

### Module boundaries

| Module | Responsibility | Must not |
| --- | --- | --- |
| `src/core/types.ts` | Shared data types | Contain behavior |
| `src/core/graph.ts` | Adjacency, pathfinding, positions along a path | Know waves or UI |
| `src/core/catalog.ts` re-export or `src/content/catalog.ts` | Attacker and defense stats | Store match state |
| `src/core/session.ts` | One level attempt: placement, waves, combat, win/loss | Persist hints or draw |
| `src/core/hints.ts` | Per-level hint enablement | Decide UI layout |
| `src/core/validate.ts` | Level data checks | Run combat |
| `src/content/levels/*.ts` | One level each | Import `src/app` |
| `src/app/*` | Rendering, input, screens | Reimplement combat math |

## Data model

### LevelDef

- `id`, `index`, `name`, `summary`
- `objective`
- `hint` — player-facing text, shown only after unlock and only when the player asks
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

Hint enablement is **not** stored on the session. A retry creates a new session. `HintBook` keeps unlocks across attempts.

### Catalogs

Attackers: Scout, Sprinter, Brute, Shielded.  
Defenses: Pulse Turret, Slow Beacon, Heavy Cannon, Burst Node.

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
- Persist unlocks in `localStorage` under a single key so a refresh still counts as a retry. Persistence is a scaffold choice; the owner may keep unlocks in memory only.

UI:

- Hint control is visible but disabled until unlock.
- After unlock, the player must activate the control to read the hint.
- Closing the hint panel does not disable the hint.

Tests must cover: locked at start, still locked after a win, unlocks after one fail, `checkHint` returns the level text after unlock, retry stays unlocked, unlocking level 1 does not unlock level 2.

## Campaign levels

All ten levels are part of the design. Implement them as data. If a later session cannot finish every file, keep this section as the source of truth and list missing ids in `AGENTS.md`.

Shared loss condition unless noted: core HP reaches 0.  
Shared win condition unless noted: every wave is cleared and core HP is above 0.

Coordinates use a 960×540 playfield.

### Level 1 — First Watch

- **Objective:** Learn to place one turret and survive a single lane.
- **Layout:** Entry West `(80,270)` — Relay Mid `(360,270)` — Core `(820,270)`. Extra placeable Relay North `(360,190)` linked to Mid.
- **Attackers:** 8 Scouts from West, one wave.
- **Defenses:** Pulse Turret.
- **Difficulty:** Tutorial. 120 credits, 6 core HP. An undefended run fails, so the hint can unlock.
- **Win / loss:** Clear the wave / core HP 0.
- **Hint:** “Place a Pulse Turret on the middle relay before you start the wave. It can cover the path to the core.”

### Level 2 — Twin Gates

- **Objective:** Defend two entries that merge before the core.
- **Layout:** Entry North `(90,120)` and Entry South `(90,420)` both link to Junction `(400,270)`, then Core `(840,270)`. Extra relay `(400,140)`.
- **Attackers:** Two waves of Scouts, both gates used.
- **Defenses:** Pulse Turret.
- **Difficulty:** Easy. 160 credits, 10 core HP.
- **Win / loss:** Clear both waves / core HP 0.
- **Hint:** “Both gates feed the same junction. A turret there can cover the two lanes at once.”

### Level 3 — Fast Lane

- **Objective:** Stop Sprinters on a longer path.
- **Layout:** West entry, three bends, core on the right. Placeable nodes on each bend.
- **Attackers:** Sprinters, two waves.
- **Defenses:** Pulse Turret, Slow Beacon.
- **Difficulty:** Easy. 170 credits, 10 core HP.
- **Win / loss:** Clear both waves / core HP 0.
- **Hint:** “Sprinters outrun a lone turret. Put a Slow Beacon on the first bend so later shots can land.”

### Level 4 — Heavy Packets

- **Objective:** Kill Brutes before they reach the core.
- **Layout:** One main lane with two side nodes for extra coverage.
- **Attackers:** Scouts mixed with Brutes, two waves.
- **Defenses:** Pulse Turret, Heavy Cannon.
- **Difficulty:** Medium. 200 credits, 10 core HP.
- **Win / loss:** Clear both waves / core HP 0.
- **Hint:** “Brutes soak Pulse fire. Keep a Heavy Cannon on the node nearest the core.”

### Level 5 — Crosslink

- **Objective:** Hold a mesh with three entries.
- **Layout:** Entries on west, north, and south; several relays; one core on the east.
- **Attackers:** Scouts and Sprinters, three waves, rotating entries.
- **Defenses:** Pulse Turret, Slow Beacon, Heavy Cannon.
- **Difficulty:** Medium. 220 credits, 12 core HP.
- **Win / loss:** Clear three waves / core HP 0.
- **Hint:** “Each wave favors a different entry. Cover the lane that lights up first, then spend leftover credits on the others.”

### Level 6 — Split Attention

- **Objective:** Defend approaches from opposite sides.
- **Layout:** West entry and east entry, core in the center, relays on both arms.
- **Attackers:** Simultaneous spawns from both sides, three waves.
- **Defenses:** Pulse Turret, Slow Beacon, Heavy Cannon.
- **Difficulty:** Medium. 230 credits, 12 core HP.
- **Win / loss:** Clear three waves / core HP 0.
- **Hint:** “One turret cannot watch both arms. Split your credits across the west and east approaches.”

### Level 7 — Thin Budget

- **Objective:** Win with too few credits to cover every node.
- **Layout:** Three paths that share a single choke before the core.
- **Attackers:** Mixed Scouts, Sprinters, and Brutes, three waves.
- **Defenses:** Pulse Turret, Slow Beacon, Heavy Cannon.
- **Difficulty:** Hard. 180 credits, 10 core HP.
- **Win / loss:** Clear three waves / core HP 0.
- **Hint:** “You cannot buy a turret for every node. Spend on the choke where the three paths meet.”

### Level 8 — Shield Line

- **Objective:** Handle Shielded units that take reduced damage.
- **Layout:** Long lane with two high-ground relays off the path.
- **Attackers:** Shielded units escorted by Scouts, three waves.
- **Defenses:** Pulse Turret, Slow Beacon, Heavy Cannon.
- **Difficulty:** Hard. 240 credits, 12 core HP.
- **Win / loss:** Clear three waves / core HP 0.
- **Hint:** “Shielded units take reduced damage. Slow them first, then focus Heavy Cannon fire.”

### Level 9 — Night Swarm

- **Objective:** Break up dense Sprinter packs.
- **Layout:** Wide middle corridor with nodes that can cover several links.
- **Attackers:** Large Sprinter waves plus a few Brutes, four waves.
- **Defenses:** All four types, including Burst Node.
- **Difficulty:** Hard. 260 credits, 12 core HP.
- **Win / loss:** Clear four waves / core HP 0.
- **Hint:** “Swarms bunch up on the long middle edge. A Burst Node there can hit several attackers at once.”

### Level 10 — Core Siege

- **Objective:** Survive the mixed finale.
- **Layout:** Full mesh: three entries, central relays, core on the east.
- **Attackers:** All four types across five waves. Last waves bring Shielded units and Brutes.
- **Defenses:** All four types.
- **Difficulty:** Finale. 280 credits, 12 core HP.
- **Win / loss:** Clear five waves / core HP 0.
- **Hint:** “Save some credits for the last two waves. The Shielded units and Brutes arrive after the swarm.”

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

- Level select, canvas graph, placement, wave start, pause, restart.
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

- Confirm or replace theme, campaign length, and hint copy.
- Do not publish unless asked.

Acceptance:

- Open decisions table is updated from owner answers.

## Testing strategy

- Unit-test `src/core` in Node.
- Validate every level file: unique node ids, edges point at real nodes, exactly one core, at least one entry, every wave entry can reach the core, allowed defenses exist, hint is non-empty.
- Keep UI tests optional. Browser play is required for placement and hint controls.
- Do not snapshot canvas pixels.

## Next agent start

Follow [AGENTS.md](../AGENTS.md). If the playable loop is unfinished, implement M1 then M2 before adding extras.
