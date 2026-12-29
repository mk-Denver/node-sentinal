import { DEFAULT_RELAYS } from "../nostr/constants";
import { parseRelayList } from "../nostr/relays";
import { emptyProgress } from "../nostr/score";
import { sanitizeProgress } from "../nostr/validate-progress";
import type { PlayerProgress, SavedSignerSession } from "../nostr/types";

const HINT_KEY = "node-defense-hint-unlocks";
const PROGRESS_KEY = "node-sentinel-progress-v1";
const RELAY_KEY = "node-sentinel-relays-v1";
const SESSION_KEY = "node-sentinel-signer-v1";
const PUBLISH_NOTICE_KEY = "node-sentinel-publish-notice-v1";

export function loadHintUnlocks(): string[] {
  try {
    const raw = localStorage.getItem(HINT_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

export function saveHintUnlocks(levelIds: readonly string[]): void {
  localStorage.setItem(HINT_KEY, JSON.stringify([...levelIds]));
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) {
        const sanitized = sanitizeProgress(parsed as PlayerProgress);
        if (Object.keys(sanitized.levels).length > 0 || Object.keys((parsed as PlayerProgress).levels ?? {}).length === 0) {
          return sanitized;
        }
      }
    }
  } catch {
    // Fall through to hint migration.
  }
  const migrated = emptyProgress(Math.floor(Date.now() / 1000));
  for (const levelId of loadHintUnlocks()) {
    migrated.levels[levelId] = {
      attempts: 0,
      wins: 0,
      losses: 0,
      completed: false,
      hintUnlocked: true,
      hintUsed: false,
      best: null,
    };
  }
  return sanitizeProgress(migrated);
}

export function saveProgress(progress: PlayerProgress): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  saveHintUnlocks(
    Object.entries(progress.levels)
      .filter(([, level]) => level.hintUnlocked)
      .map(([levelId]) => levelId),
  );
}

export function loadRelays(): string[] {
  try {
    const raw = localStorage.getItem(RELAY_KEY);
    if (raw) {
      const parsed = parseRelayList(raw);
      if (parsed.length > 0) {
        return parsed;
      }
      if (raw.trim() === "") {
        return [];
      }
    }
  } catch {
    // Use defaults.
  }
  const fromEnv = import.meta.env.VITE_NOSTR_RELAYS;
  if (typeof fromEnv === "string" && fromEnv.trim()) {
    const parsed = parseRelayList(fromEnv);
    if (parsed.length > 0) {
      return parsed;
    }
  }
  return [...DEFAULT_RELAYS];
}

export function saveRelays(relays: readonly string[]): void {
  localStorage.setItem(RELAY_KEY, relays.join("\n"));
}

export function loadSignerSession(): SavedSignerSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const record = parsed as SavedSignerSession;
    if ((record.method !== "nip07" && record.method !== "nip46") || typeof record.pubkey !== "string") {
      return null;
    }
    return record;
  } catch {
    return null;
  }
}

export function saveSignerSession(session: SavedSignerSession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function loadPublishNoticeSeen(): boolean {
  return localStorage.getItem(PUBLISH_NOTICE_KEY) === "1";
}

export function savePublishNoticeSeen(): void {
  localStorage.setItem(PUBLISH_NOTICE_KEY, "1");
}
