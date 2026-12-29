import { applySeed } from "./seed";
import { GameSession } from "./session";
import { MAX_RUN_TICKS, TICK_DT } from "./tick";
import type { RunInput } from "./inputs";
import type { Catalogs, GameSnapshot, LevelDef } from "./types";

export interface ReplaySuccess {
  ok: true;
  snapshot: GameSnapshot;
  hintUsed: boolean;
}

export interface ReplayFailure {
  ok: false;
  reason: string;
}

export function replayRun(options: {
  level: LevelDef;
  catalogs: Catalogs;
  seed: string;
  inputs: readonly RunInput[];
}): ReplaySuccess | ReplayFailure {
  const level = applySeed(options.level, options.seed);
  const session = new GameSession(level, options.catalogs, options.seed);
  const inputs = [...options.inputs].sort((a, b) => a.tick - b.tick);
  let cursor = 0;
  let hintUsed = false;
  let lastTick = -1;

  for (const input of inputs) {
    if (input.tick < lastTick) {
      return { ok: false, reason: "Inputs are out of order" };
    }
    lastTick = input.tick;
  }

  for (let tick = 0; tick <= MAX_RUN_TICKS; tick += 1) {
    while (cursor < inputs.length && inputs[cursor]?.tick === tick) {
      const input = inputs[cursor]!;
      cursor += 1;
      if (input.type === "hint") {
        hintUsed = true;
        continue;
      }
      if (input.type === "place") {
        const placed = session.placeDefense(input.nodeId, input.defenseId);
        if (!placed.ok) {
          return { ok: false, reason: placed.reason ?? "Illegal placement" };
        }
        continue;
      }
      const started = session.startWave();
      if (!started.ok) {
        return { ok: false, reason: started.reason ?? "Illegal wave start" };
      }
    }

    const phase = session.snapshot().phase;
    if (phase === "won" || phase === "lost") {
      if (cursor < inputs.length) {
        return { ok: false, reason: "Inputs continue after the run ended" };
      }
      return { ok: true, snapshot: session.snapshot(), hintUsed };
    }

    if (phase === "combat") {
      session.tick(TICK_DT);
    }
  }

  return { ok: false, reason: "Run exceeded the tick limit" };
}
