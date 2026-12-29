import { CATALOGS } from "../content/catalog";
import { LEVELS } from "../content/levels";
import type { LevelDef } from "../core/types";

export interface LevelBounds {
  id: string;
  index: number;
  coreHp: number;
  maxCredits: number;
}

function rewardsFor(level: LevelDef): number {
  let total = 0;
  for (const wave of level.waves) {
    for (const spawn of wave.spawns) {
      const attacker = CATALOGS.attackers[spawn.attackerTypeId];
      total += spawn.count * (attacker?.reward ?? 0);
    }
  }
  return total;
}

export const LEVEL_BOUNDS: readonly LevelBounds[] = LEVELS.map((level) => ({
  id: level.id,
  index: level.index,
  coreHp: level.coreHp,
  maxCredits: level.startingCredits + rewardsFor(level),
}));

const BOUNDS_BY_ID = new Map(LEVEL_BOUNDS.map((entry) => [entry.id, entry]));

export function boundsFor(levelId: string): LevelBounds | undefined {
  return BOUNDS_BY_ID.get(levelId);
}

export function knownLevelIds(): string[] {
  return LEVEL_BOUNDS.map((entry) => entry.id);
}
