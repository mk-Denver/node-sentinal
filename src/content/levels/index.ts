import { validateLevel } from "../../core/validate";
import type { LevelDef } from "../../core/types";
import { CATALOGS } from "../catalog";
import { level01 } from "./level-01";
import { level02 } from "./level-02";
import { level03 } from "./level-03";
import { level04 } from "./level-04";
import { level05 } from "./level-05";
import { level06 } from "./level-06";
import { level07 } from "./level-07";
import { level08 } from "./level-08";
import { level09 } from "./level-09";
import { level10 } from "./level-10";

export const LEVELS: LevelDef[] = [
  level01,
  level02,
  level03,
  level04,
  level05,
  level06,
  level07,
  level08,
  level09,
  level10,
];

for (const level of LEVELS) {
  const errors = validateLevel(level, CATALOGS);
  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }
}

export function getLevel(levelId: string): LevelDef {
  const level = LEVELS.find((entry) => entry.id === levelId);
  if (!level) {
    throw new Error(`Unknown level ${levelId}`);
  }
  return level;
}
