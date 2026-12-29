import { boundsFor } from "./bounds";
import type { BestRun, CampaignTotals, LevelProgress, PlayerProgress } from "./types";

/**
 * Campaign ranking score. Client-reported values are recomputed from the
 * recorded best run. Signatures prove who published a result, not that the
 * run was honest.
 *
 * Per completed level:
 *   400
 *   + 100 * level index
 *   + 50 * remaining ledger HP
 *   + remaining credits
 *   + max(0, 120 - elapsed seconds)
 *
 * Hint use is recorded on the run and is not part of the score.
 * Incomplete levels add 0. Rank by score, then levels completed, then pubkey.
 */
export function scoreBestRun(levelId: string, best: BestRun): number {
  const bounds = boundsFor(levelId);
  if (!bounds) {
    return 0;
  }
  const elapsedSeconds = Math.floor(Math.max(0, best.elapsedMs) / 1000);
  const timeBonus = Math.max(0, 120 - elapsedSeconds);
  return 400 + 100 * bounds.index + 50 * best.coreHp + best.credits + timeBonus;
}

export function emptyLevelProgress(): LevelProgress {
  return {
    attempts: 0,
    wins: 0,
    losses: 0,
    completed: false,
    hintUnlocked: false,
    hintUsed: false,
    best: null,
  };
}

export function emptyProgress(now = 0): PlayerProgress {
  return {
    schema: "node-sentinel.progress.v1",
    updatedAt: now,
    levels: {},
  };
}

export function totalsFor(progress: PlayerProgress): CampaignTotals {
  let levelsCompleted = 0;
  let score = 0;
  let hintsUsed = 0;
  let attempts = 0;
  let wins = 0;
  let losses = 0;
  for (const [levelId, level] of Object.entries(progress.levels)) {
    attempts += level.attempts;
    wins += level.wins;
    losses += level.losses;
    if (level.hintUsed) {
      hintsUsed += 1;
    }
    if (level.completed && level.best) {
      levelsCompleted += 1;
      score += scoreBestRun(levelId, level.best);
    }
  }
  return { levelsCompleted, score, hintsUsed, attempts, wins, losses };
}

export function isBetterRun(levelId: string, candidate: BestRun, current: BestRun | null): boolean {
  if (!current) {
    return true;
  }
  const candidateScore = scoreBestRun(levelId, candidate);
  const currentScore = scoreBestRun(levelId, current);
  if (candidateScore !== currentScore) {
    return candidateScore > currentScore;
  }
  if (candidate.coreHp !== current.coreHp) {
    return candidate.coreHp > current.coreHp;
  }
  if (candidate.credits !== current.credits) {
    return candidate.credits > current.credits;
  }
  return candidate.elapsedMs < current.elapsedMs;
}
