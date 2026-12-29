import { APP_ID, MAX_LEVEL_SCORE, STANDING_SCHEMA, VERIFIED_KIND } from "./constants";
import { boundsFor } from "./bounds";
import { scoreBestRun } from "./score";
import { hasAppTags, verifySignedEvent } from "./schema";
import type { BestRun, NostrEvent, StandingRecord } from "./types";

export { VERIFIED_KIND };
export const VERIFIED_SCHEMA = `${APP_ID}.verified.v1`;
export const AUTH_KIND = 24240;

export interface VerifiedResult {
  schema: string;
  player: string;
  levelId: string;
  seed: string;
  runId: string;
  score: number;
  coreHp: number;
  coreMaxHp: number;
  credits: number;
  elapsedMs: number;
  hintUsed: boolean;
  inputsHash: string;
  updatedAt: number;
}

export function verifiedDTag(player: string, levelId: string): string {
  return `${APP_ID}:verified:v1:${player}:${levelId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asInt(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

export function parseVerifiedContent(content: string): VerifiedResult | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content) as unknown;
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed.schema !== VERIFIED_SCHEMA) {
    return null;
  }
  const player = typeof parsed.player === "string" ? parsed.player : "";
  const levelId = typeof parsed.levelId === "string" ? parsed.levelId : "";
  const seed = typeof parsed.seed === "string" ? parsed.seed : "";
  const runId = typeof parsed.runId === "string" ? parsed.runId : "";
  const inputsHash = typeof parsed.inputsHash === "string" ? parsed.inputsHash : "";
  const score = asInt(parsed.score);
  const coreHp = asInt(parsed.coreHp);
  const coreMaxHp = asInt(parsed.coreMaxHp);
  const credits = asInt(parsed.credits);
  const elapsedMs = asInt(parsed.elapsedMs);
  const updatedAt = asInt(parsed.updatedAt);
  const hintUsed = typeof parsed.hintUsed === "boolean" ? parsed.hintUsed : null;
  const bounds = boundsFor(levelId);
  if (
    !/^[0-9a-f]{64}$/.test(player) ||
    !bounds ||
    seed.length < 16 ||
    !runId ||
    !inputsHash ||
    score === null ||
    coreHp === null ||
    coreMaxHp === null ||
    credits === null ||
    elapsedMs === null ||
    updatedAt === null ||
    hintUsed === null
  ) {
    return null;
  }
  if (coreMaxHp !== bounds.coreHp || coreHp < 1 || coreHp > coreMaxHp) {
    return null;
  }
  if (credits < 0 || credits > bounds.maxCredits || elapsedMs < 0) {
    return null;
  }
  const best: BestRun = { coreHp, coreMaxHp, credits, elapsedMs, hintUsed, score: 0 };
  const expected = scoreBestRun(levelId, best);
  if (score !== expected || score < 1 || score > MAX_LEVEL_SCORE) {
    return null;
  }
  return {
    schema: VERIFIED_SCHEMA,
    player,
    levelId,
    seed,
    runId,
    score,
    coreHp,
    coreMaxHp,
    credits,
    elapsedMs,
    hintUsed,
    inputsHash,
    updatedAt,
  };
}

export function parseVerifiedEvent(
  event: NostrEvent,
  verifierPubkeys: readonly string[],
): VerifiedResult | null {
  if (!verifySignedEvent(event) || event.kind !== VERIFIED_KIND) {
    return null;
  }
  if (!verifierPubkeys.includes(event.pubkey)) {
    return null;
  }
  const player = event.tags.find((tag) => tag[0] === "p")?.[1];
  const parsed = parseVerifiedContent(event.content);
  if (!parsed || !player || player !== parsed.player) {
    return null;
  }
  if (!hasAppTags(event, verifiedDTag(parsed.player, parsed.levelId))) {
    return null;
  }
  return parsed;
}

export function standingFromVerified(results: readonly VerifiedResult[], updatedAt: number): StandingRecord {
  const bestByLevel = new Map<string, VerifiedResult>();
  for (const result of results) {
    const current = bestByLevel.get(result.levelId);
    if (!current || result.score > current.score) {
      bestByLevel.set(result.levelId, result);
    }
  }
  let score = 0;
  let hintsUsed = 0;
  for (const result of bestByLevel.values()) {
    score += result.score;
    if (result.hintUsed) {
      hintsUsed += 1;
    }
  }
  return {
    schema: STANDING_SCHEMA,
    score,
    levelsCompleted: bestByLevel.size,
    hintsUsed,
    attempts: results.length,
    updatedAt,
  };
}
