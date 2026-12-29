import { AUTH_KIND } from "../nostr/verified";
import type { EventSigner, NostrEvent } from "../nostr/types";
import type { RunInput } from "../core/inputs";

export interface VerifierHealth {
  ok: boolean;
  pubkey: string;
  powDifficulty: number;
  wotMode: string;
}

export interface RankedRun {
  runId: string;
  runSecret: string;
  seed: string;
  startedAt: number;
  tickMs: number;
}

function verifierUrl(): string | null {
  const value = import.meta.env.VITE_VERIFIER_URL;
  return typeof value === "string" && value.trim() ? value.replace(/\/$/, "") : null;
}

export function configuredVerifierPubkeys(): string[] {
  const value = import.meta.env.VITE_VERIFIER_PUBKEYS;
  if (typeof value !== "string" || !value.trim()) {
    return [];
  }
  return value
    .split(/[\s,]+/)
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => /^[0-9a-f]{64}$/.test(entry));
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const base = verifierUrl();
  if (!base) {
    throw new Error("Verifier URL is not configured");
  }
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const parsed = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(parsed.error ?? "Verifier request failed");
  }
  return parsed;
}

export async function probeVerifier(): Promise<VerifierHealth | null> {
  const base = verifierUrl();
  if (!base) {
    return null;
  }
  try {
    const response = await fetch(`${base}/health`);
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as VerifierHealth;
  } catch {
    return null;
  }
}

export async function beginRankedRun(
  signer: EventSigner,
  levelId: string,
): Promise<RankedRun> {
  const pubkey = await signer.getPublicKey();
  const challenge = await post<{ nonce: string }>("/challenge", { pubkey });
  const auth: NostrEvent = await signer.signEvent({
    kind: AUTH_KIND,
    created_at: Math.floor(Date.now() / 1000),
    tags: [
      ["challenge", challenge.nonce],
      ["level", levelId],
    ],
    content: "node-sentinel ranked run",
  });
  return post<RankedRun>("/runs/start", { pubkey, levelId, auth });
}

export async function sendRankedInput(run: RankedRun, input: RunInput): Promise<void> {
  await post(`/runs/${run.runId}/input`, { runSecret: run.runSecret, input });
}

export async function finishRankedRun(
  run: RankedRun,
  inputs: readonly RunInput[],
): Promise<{ accepted: boolean; flagged: boolean; reason?: string; score?: number }> {
  return post(`/runs/${run.runId}/finish`, { runSecret: run.runSecret, inputs });
}

export function hasVerifierUrl(): boolean {
  return verifierUrl() !== null;
}
