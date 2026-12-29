import { verifyEvent } from "nostr-tools/pure";
import { boundsFor } from "./bounds";
import {
  APP_ID,
  MAX_ATTEMPTS,
  MAX_CAMPAIGN_SCORE,
  MAX_ELAPSED_MS,
  MAX_LEVEL_SCORE,
  PROGRESS_D_TAG,
  PROGRESS_KIND,
  PROGRESS_SCHEMA,
  STANDING_D_TAG,
  STANDING_KIND,
  STANDING_SCHEMA,
} from "./constants";
import { scoreBestRun, totalsFor } from "./score";
import type {
  BestRun,
  LevelProgress,
  NostrEvent,
  PlayerProgress,
  StandingRecord,
} from "./types";

export interface ParseFailure {
  ok: false;
  reason: string;
}

export interface ProgressParseSuccess {
  ok: true;
  progress: PlayerProgress;
}

export interface StandingParseSuccess {
  ok: true;
  standing: StandingRecord;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asInt(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return null;
  }
  return value;
}

function asBool(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function tagValue(event: NostrEvent, name: string): string | undefined {
  return event.tags.find((tag) => tag[0] === name)?.[1];
}

export function hasAppTags(event: NostrEvent, dTag: string): boolean {
  return tagValue(event, "d") === dTag && event.tags.some((tag) => tag[0] === "t" && tag[1] === APP_ID);
}

export function verifySignedEvent(event: NostrEvent): boolean {
  try {
    return verifyEvent({
      id: event.id,
      pubkey: event.pubkey,
      created_at: event.created_at,
      kind: event.kind,
      tags: event.tags,
      content: event.content,
      sig: event.sig,
    });
  } catch {
    return false;
  }
}

function parseBest(levelId: string, value: unknown): BestRun | null | undefined {
  if (value === null) {
    return null;
  }
  if (!isRecord(value)) {
    return undefined;
  }
  const bounds = boundsFor(levelId);
  if (!bounds) {
    return undefined;
  }
  const coreHp = asInt(value.coreHp);
  const coreMaxHp = asInt(value.coreMaxHp);
  const credits = asInt(value.credits);
  const elapsedMs = asInt(value.elapsedMs);
  const hintUsed = asBool(value.hintUsed);
  if (
    coreHp === null ||
    coreMaxHp === null ||
    credits === null ||
    elapsedMs === null ||
    hintUsed === null
  ) {
    return undefined;
  }
  if (coreMaxHp !== bounds.coreHp || coreHp < 1 || coreHp > coreMaxHp) {
    return undefined;
  }
  if (credits < 0 || credits > bounds.maxCredits) {
    return undefined;
  }
  if (elapsedMs < 0 || elapsedMs > MAX_ELAPSED_MS) {
    return undefined;
  }
  const best: BestRun = {
    coreHp,
    coreMaxHp,
    credits,
    elapsedMs,
    hintUsed,
    score: 0,
  };
  best.score = scoreBestRun(levelId, best);
  if (best.score < 1 || best.score > MAX_LEVEL_SCORE) {
    return undefined;
  }
  if (value.score !== undefined) {
    const reported = asInt(value.score);
    if (reported === null || reported !== best.score) {
      return undefined;
    }
  }
  return best;
}

function parseLevel(levelId: string, value: unknown): LevelProgress | null {
  if (!boundsFor(levelId) || !isRecord(value)) {
    return null;
  }
  const attempts = asInt(value.attempts);
  const wins = asInt(value.wins);
  const losses = asInt(value.losses);
  const completed = asBool(value.completed);
  const hintUnlocked = asBool(value.hintUnlocked);
  const hintUsed = asBool(value.hintUsed);
  if (
    attempts === null ||
    wins === null ||
    losses === null ||
    completed === null ||
    hintUnlocked === null ||
    hintUsed === null
  ) {
    return null;
  }
  if (
    attempts < 0 ||
    wins < 0 ||
    losses < 0 ||
    attempts > MAX_ATTEMPTS ||
    wins > attempts ||
    losses > attempts ||
    wins + losses > attempts
  ) {
    return null;
  }
  if (hintUsed && !hintUnlocked) {
    return null;
  }
  const best = parseBest(levelId, value.best ?? null);
  if (best === undefined) {
    return null;
  }
  if (completed !== (wins > 0 && best !== null)) {
    return null;
  }
  if (!completed && best !== null) {
    return null;
  }
  return { attempts, wins, losses, completed, hintUnlocked, hintUsed, best };
}

export function parseProgressContent(content: string): ProgressParseSuccess | ParseFailure {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content) as unknown;
  } catch {
    return { ok: false, reason: "Progress content is not JSON" };
  }
  if (!isRecord(parsed) || parsed.schema !== PROGRESS_SCHEMA || !isRecord(parsed.levels)) {
    return { ok: false, reason: "Progress schema mismatch" };
  }
  const updatedAt = asInt(parsed.updatedAt);
  if (updatedAt === null || updatedAt < 0) {
    return { ok: false, reason: "Progress updatedAt is invalid" };
  }
  const levels: Record<string, LevelProgress> = {};
  for (const [levelId, value] of Object.entries(parsed.levels)) {
    const level = parseLevel(levelId, value);
    if (!level) {
      return { ok: false, reason: `Progress for ${levelId} is invalid` };
    }
    levels[levelId] = level;
  }
  return {
    ok: true,
    progress: { schema: PROGRESS_SCHEMA, updatedAt, levels },
  };
}

export function parseStandingContent(content: string): StandingParseSuccess | ParseFailure {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content) as unknown;
  } catch {
    return { ok: false, reason: "Standing content is not JSON" };
  }
  if (!isRecord(parsed) || parsed.schema !== STANDING_SCHEMA) {
    return { ok: false, reason: "Standing schema mismatch" };
  }
  const score = asInt(parsed.score);
  const levelsCompleted = asInt(parsed.levelsCompleted);
  const hintsUsed = asInt(parsed.hintsUsed);
  const attempts = asInt(parsed.attempts);
  const updatedAt = asInt(parsed.updatedAt);
  if (
    score === null ||
    levelsCompleted === null ||
    hintsUsed === null ||
    attempts === null ||
    updatedAt === null
  ) {
    return { ok: false, reason: "Standing fields are invalid" };
  }
  if (
    score < 0 ||
    score > MAX_CAMPAIGN_SCORE ||
    levelsCompleted < 0 ||
    levelsCompleted > 10 ||
    hintsUsed < 0 ||
    hintsUsed > 10 ||
    attempts < 0 ||
    attempts > MAX_ATTEMPTS ||
    updatedAt < 0
  ) {
    return { ok: false, reason: "Standing values are out of bounds" };
  }
  if (levelsCompleted === 0 && score !== 0) {
    return { ok: false, reason: "Score requires a completed level" };
  }
  if (score > levelsCompleted * MAX_LEVEL_SCORE) {
    return { ok: false, reason: "Score is implausible for completed levels" };
  }
  if (attempts < levelsCompleted) {
    return { ok: false, reason: "Attempts cannot be fewer than completed levels" };
  }
  return {
    ok: true,
    standing: {
      schema: STANDING_SCHEMA,
      score,
      levelsCompleted,
      hintsUsed,
      attempts,
      updatedAt,
    },
  };
}

export function parseProgressEvent(event: NostrEvent): ProgressParseSuccess | ParseFailure {
  if (!verifySignedEvent(event)) {
    return { ok: false, reason: "Progress signature is invalid" };
  }
  if (event.kind !== PROGRESS_KIND || !hasAppTags(event, PROGRESS_D_TAG)) {
    return { ok: false, reason: "Progress event kind or tags are wrong" };
  }
  return parseProgressContent(event.content);
}

export function parseStandingEvent(event: NostrEvent): StandingParseSuccess | ParseFailure {
  if (!verifySignedEvent(event)) {
    return { ok: false, reason: "Standing signature is invalid" };
  }
  if (event.kind !== STANDING_KIND || !hasAppTags(event, STANDING_D_TAG)) {
    return { ok: false, reason: "Standing event kind or tags are wrong" };
  }
  return parseStandingContent(event.content);
}

export function serializeProgress(progress: PlayerProgress): string {
  const levels: Record<string, LevelProgress> = {};
  for (const levelId of Object.keys(progress.levels).sort()) {
    const level = progress.levels[levelId];
    if (!level) {
      continue;
    }
    levels[levelId] = {
      ...level,
      best: level.best
        ? { ...level.best, score: scoreBestRun(levelId, level.best) }
        : null,
    };
  }
  return JSON.stringify({
    schema: PROGRESS_SCHEMA,
    updatedAt: progress.updatedAt,
    levels,
  });
}

export function standingFromProgress(progress: PlayerProgress): StandingRecord {
  const totals = totalsFor(progress);
  return {
    schema: STANDING_SCHEMA,
    score: totals.score,
    levelsCompleted: totals.levelsCompleted,
    hintsUsed: totals.hintsUsed,
    attempts: totals.attempts,
    updatedAt: progress.updatedAt,
  };
}

export function serializeStanding(standing: StandingRecord): string {
  return JSON.stringify({
    schema: STANDING_SCHEMA,
    score: standing.score,
    levelsCompleted: standing.levelsCompleted,
    hintsUsed: standing.hintsUsed,
    attempts: standing.attempts,
    updatedAt: standing.updatedAt,
  });
}
