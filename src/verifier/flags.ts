import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { actionFingerprint, type RunInput } from "../core/inputs";

export interface FlagRecord {
  runId: string;
  player: string;
  levelId: string;
  reason: string;
  at: number;
}

export interface CompletedTape {
  player: string;
  levelId: string;
  fingerprint: string;
  ticks: number[];
}

export class FlagBook {
  readonly flags: FlagRecord[] = [];
  readonly tapes: CompletedTape[] = [];
  private readonly path: string;

  constructor(dataDir: string) {
    mkdirSync(dataDir, { recursive: true });
    this.path = join(dataDir, "flags.json");
    this.load();
  }

  add(record: FlagRecord): void {
    this.flags.push(record);
    this.save();
  }

  remember(player: string, levelId: string, inputs: readonly RunInput[]): void {
    this.tapes.push({
      player,
      levelId,
      fingerprint: actionFingerprint(inputs),
      ticks: inputs.filter((input) => input.type !== "hint").map((input) => input.tick),
    });
  }

  similarAcrossAccounts(player: string, levelId: string, inputs: readonly RunInput[]): string | null {
    const fingerprint = actionFingerprint(inputs);
    const ticks = inputs.filter((input) => input.type !== "hint").map((input) => input.tick);
    if (ticks.length < 4) {
      return null;
    }
    for (const tape of this.tapes) {
      if (tape.player === player || tape.levelId !== levelId) {
        continue;
      }
      if (tape.fingerprint && tape.fingerprint === fingerprint && ticksClose(tape.ticks, ticks)) {
        return `Near-identical input sequence also seen from ${tape.player}`;
      }
    }
    return null;
  }

  private load(): void {
    try {
      const parsed: unknown = JSON.parse(readFileSync(this.path, "utf8"));
      if (Array.isArray(parsed)) {
        this.flags.push(...(parsed as FlagRecord[]));
      }
    } catch {
      // First run.
    }
  }

  private save(): void {
    writeFileSync(this.path, JSON.stringify(this.flags, null, 2));
  }
}

function ticksClose(left: readonly number[], right: readonly number[]): boolean {
  if (left.length !== right.length || left.length === 0) {
    return left.length === right.length;
  }
  let close = 0;
  for (let i = 0; i < left.length; i += 1) {
    if (Math.abs((left[i] ?? 0) - (right[i] ?? 0)) <= 2) {
      close += 1;
    }
  }
  return close / left.length >= 0.9;
}
