import { PROGRESS_SCHEMA } from "./constants";
import { emptyLevelProgress, emptyProgress, isBetterRun, scoreBestRun } from "./score";
import type { AttemptResult, BestRun, LevelProgress, PlayerProgress } from "./types";

function cloneLevel(level: LevelProgress): LevelProgress {
  return {
    ...level,
    best: level.best ? { ...level.best } : null,
  };
}

export function cloneProgress(progress: PlayerProgress): PlayerProgress {
  const levels: Record<string, LevelProgress> = {};
  for (const [levelId, level] of Object.entries(progress.levels)) {
    levels[levelId] = cloneLevel(level);
  }
  return {
    schema: PROGRESS_SCHEMA,
    updatedAt: progress.updatedAt,
    levels,
  };
}

function levelOf(progress: PlayerProgress, levelId: string): LevelProgress {
  const existing = progress.levels[levelId];
  if (existing) {
    return existing;
  }
  const created = emptyLevelProgress();
  progress.levels[levelId] = created;
  return created;
}

export function hintUnlockedIds(progress: PlayerProgress): string[] {
  return Object.entries(progress.levels)
    .filter(([, level]) => level.hintUnlocked)
    .map(([levelId]) => levelId)
    .sort();
}

export function applyHintUnlocks(progress: PlayerProgress, levelIds: readonly string[]): PlayerProgress {
  const next = cloneProgress(progress);
  for (const levelId of levelIds) {
    const level = levelOf(next, levelId);
    level.hintUnlocked = true;
  }
  return next;
}

export function recordAttempt(progress: PlayerProgress, attempt: AttemptResult, now: number): PlayerProgress {
  const next = cloneProgress(progress);
  const level = levelOf(next, attempt.levelId);
  level.attempts += 1;
  if (attempt.hintUsed && level.hintUnlocked) {
    level.hintUsed = true;
  }
  if (attempt.outcome === "lost") {
    level.losses += 1;
    level.hintUnlocked = true;
  } else {
    level.wins += 1;
    level.completed = true;
    const best: BestRun = {
      coreHp: attempt.coreHp,
      coreMaxHp: attempt.coreMaxHp,
      credits: attempt.credits,
      elapsedMs: attempt.elapsedMs,
      hintUsed: attempt.hintUsed,
      score: 0,
    };
    best.score = scoreBestRun(attempt.levelId, best);
    if (isBetterRun(attempt.levelId, best, level.best)) {
      level.best = best;
    }
  }
  next.updatedAt = now;
  return next;
}

export function recordHintUsed(progress: PlayerProgress, levelId: string, now: number): PlayerProgress {
  const next = cloneProgress(progress);
  const level = levelOf(next, levelId);
  if (!level.hintUnlocked) {
    return progress;
  }
  if (level.hintUsed) {
    return progress;
  }
  level.hintUsed = true;
  next.updatedAt = now;
  return next;
}

function mergeBest(levelId: string, left: BestRun | null, right: BestRun | null): BestRun | null {
  if (!left) {
    return right ? { ...right } : null;
  }
  if (!right) {
    return { ...left };
  }
  return isBetterRun(levelId, right, left) ? { ...right } : { ...left };
}

/**
 * Snapshot merge for two devices. Counts take the larger value rather than a
 * sum, because replaceable events do not carry a full attempt log.
 */
export function mergeProgress(local: PlayerProgress, remote: PlayerProgress): PlayerProgress {
  const next = emptyProgress(Math.max(local.updatedAt, remote.updatedAt));
  const ids = new Set([...Object.keys(local.levels), ...Object.keys(remote.levels)]);
  for (const levelId of ids) {
    const a = local.levels[levelId] ?? emptyLevelProgress();
    const b = remote.levels[levelId] ?? emptyLevelProgress();
    const wins = Math.max(a.wins, b.wins);
    const best = mergeBest(levelId, a.best, b.best);
    next.levels[levelId] = {
      attempts: Math.max(a.attempts, b.attempts),
      wins,
      losses: Math.max(a.losses, b.losses),
      completed: a.completed || b.completed || wins > 0,
      hintUnlocked: a.hintUnlocked || b.hintUnlocked,
      hintUsed: a.hintUsed || b.hintUsed,
      best: wins > 0 ? best : null,
    };
    if (next.levels[levelId]?.completed && !next.levels[levelId]?.best) {
      next.levels[levelId]!.completed = Boolean(best);
    }
  }
  return next;
}
