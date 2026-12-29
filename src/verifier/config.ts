import { parseRelayList } from "../nostr/relays";
import { DEFAULT_RELAYS } from "../nostr/constants";
import { hexToBytes, isHexPubkey } from "../nostr/hex";
import { getPublicKey } from "nostr-tools/pure";

export type WotMode = "off" | "allowlist" | "trust-root" | "follows-root";

export interface VerifierConfig {
  host: string;
  port: number;
  secretKey: Uint8Array;
  pubkey: string;
  relays: string[];
  powDifficulty: number;
  wotMode: WotMode;
  allowlist: string[];
  trustRoot: string | null;
  minPlaceGapMs: number;
  maxTickLead: number;
  dataDir: string;
}

function readWotMode(value: string | undefined): WotMode {
  if (value === "allowlist" || value === "trust-root" || value === "follows-root") {
    return value;
  }
  return "off";
}

export function loadVerifierConfig(env: NodeJS.ProcessEnv = process.env): VerifierConfig {
  const secretHex = env.VERIFIER_SECRET_KEY?.trim() ?? "";
  if (!/^[0-9a-f]{64}$/i.test(secretHex)) {
    throw new Error("VERIFIER_SECRET_KEY must be a 32-byte hex key from the environment");
  }
  const secretKey = hexToBytes(secretHex.toLowerCase());
  const relays = env.VERIFIER_RELAYS ? parseRelayList(env.VERIFIER_RELAYS) : [...DEFAULT_RELAYS];
  const allowlist = (env.WOT_ALLOWLIST ?? "")
    .split(/[\s,]+/)
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => isHexPubkey(entry));
  const trustRoot = env.WOT_TRUST_ROOT?.trim().toLowerCase() ?? "";
  return {
    host: env.VERIFIER_HOST ?? "127.0.0.1",
    port: Number(env.VERIFIER_PORT ?? 8787),
    secretKey,
    pubkey: getPublicKey(secretKey),
    relays,
    powDifficulty: Math.max(0, Number(env.POW_DIFFICULTY ?? 0) || 0),
    wotMode: readWotMode(env.WOT_MODE),
    allowlist,
    trustRoot: isHexPubkey(trustRoot) ? trustRoot : null,
    minPlaceGapMs: Math.max(20, Number(env.MIN_PLACE_GAP_MS ?? 40) || 40),
    maxTickLead: Math.max(2, Number(env.MAX_TICK_LEAD ?? 8) || 8),
    dataDir: env.VERIFIER_DATA_DIR ?? "data",
  };
}
