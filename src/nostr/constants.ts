/** Application id used in Nostr `d` and `t` tags. */
export const APP_ID = "node-sentinel";

/** NIP-78 addressable app data. Used for the signed-in player's campaign save. */
export const PROGRESS_KIND = 30078;
export const PROGRESS_D_TAG = `${APP_ID}:progress:v1`;
export const PROGRESS_SCHEMA = `${APP_ID}.progress.v1`;

/**
 * Public campaign standing. Addressable so each pubkey keeps one current row.
 * This is an application-defined kind, not an official NIP kind. NIP-78 asks
 * relays to hide kind 30078 from everyone except the author, so a public
 * leaderboard cannot rely on progress events alone.
 */
export const STANDING_KIND = 30079;
export const STANDING_D_TAG = `${APP_ID}:standing:v1`;
export const STANDING_SCHEMA = `${APP_ID}.standing.v1`;

/** Verifier-signed level result. Leaderboard ranking reads only these events. */
export const VERIFIED_KIND = 30081;

export const PROFILE_KIND = 0;

export const DEFAULT_RELAYS: readonly string[] = [
  "wss://relay.damus.io",
  "wss://nos.lol",
  "wss://relay.primal.net",
  "wss://relay.nostr.band",
];

export const MAX_ATTEMPTS = 10_000;
export const MAX_ELAPSED_MS = 6 * 60 * 60 * 1000;
export const MAX_LEVEL_SCORE = 5_000;
export const MAX_CAMPAIGN_SCORE = 50_000;
export const QUERY_TIMEOUT_MS = 5_000;
export const PUBLISH_TIMEOUT_MS = 6_000;
export const SYNC_DEBOUNCE_MS = 1_600;
