import type { LevelDef } from "./types";

/**
 * Final owner rule:
 * - A level hint starts disabled.
 * - It enables after the player fails that level once.
 * - After enablement, the player checks it themselves.
 * - It stays enabled for that level on retries.
 */
export class HintBook {
  private readonly unlocked = new Set<string>();

  constructor(initialLevelIds: readonly string[] = []) {
    for (const levelId of initialLevelIds) {
      this.unlocked.add(levelId);
    }
  }

  isEnabled(levelId: string): boolean {
    return this.unlocked.has(levelId);
  }

  recordFailure(levelId: string): void {
    this.unlocked.add(levelId);
  }

  checkHint(level: LevelDef): string | null {
    if (!this.isEnabled(level.id)) {
      return null;
    }
    return level.hint;
  }

  enabledLevelIds(): string[] {
    return [...this.unlocked].sort();
  }
}
