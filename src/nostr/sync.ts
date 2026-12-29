import { PROGRESS_D_TAG, PROGRESS_KIND } from "./constants";
import { progressTemplate, standingTemplate } from "./events";
import { mergeProgress } from "./progress";
import { parseProgressEvent } from "./schema";
import type { EventSigner, PlayerProgress, RelayClient } from "./types";

export interface SyncOutcome {
  progress: PlayerProgress;
  published: boolean;
  restored: boolean;
  errors: string[];
}

function newestValidProgress(events: Parameters<typeof parseProgressEvent>[0][]): PlayerProgress | null {
  let best: { createdAt: number; id: string; progress: PlayerProgress } | null = null;
  for (const event of events) {
    const parsed = parseProgressEvent(event);
    if (!parsed.ok) {
      continue;
    }
    if (
      !best ||
      event.created_at > best.createdAt ||
      (event.created_at === best.createdAt && event.id < best.id)
    ) {
      best = { createdAt: event.created_at, id: event.id, progress: parsed.progress };
    }
  }
  return best?.progress ?? null;
}

export async function restoreProgress(
  client: RelayClient,
  relays: readonly string[],
  pubkey: string,
): Promise<{ progress: PlayerProgress | null; errors: string[] }> {
  const result = await client.query(relays, {
    kinds: [PROGRESS_KIND],
    authors: [pubkey],
    "#d": [PROGRESS_D_TAG],
  });
  return { progress: newestValidProgress(result.events), errors: result.errors };
}

export async function publishProgress(
  client: RelayClient,
  relays: readonly string[],
  signer: EventSigner,
  progress: PlayerProgress,
): Promise<{ published: boolean; errors: string[] }> {
  const createdAt = Math.max(progress.updatedAt, Math.floor(Date.now() / 1000));
  const errors: string[] = [];
  try {
    const progressEvent = await signer.signEvent(progressTemplate(progress, createdAt));
    const standingEvent = await signer.signEvent(standingTemplate(progress, createdAt));
    const progressPub = await client.publish(relays, progressEvent);
    const standingPub = await client.publish(relays, standingEvent);
    errors.push(...progressPub.errors, ...standingPub.errors);
    const published = progressPub.accepted > 0 || standingPub.accepted > 0;
    if (!published && relays.length > 0) {
      errors.push("No relay accepted the signed progress");
    }
    return { published, errors };
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "Signing failed");
    return { published: false, errors };
  }
}

export async function syncProgress(options: {
  client: RelayClient;
  relays: readonly string[];
  signer: EventSigner;
  local: PlayerProgress;
}): Promise<SyncOutcome> {
  const pubkey = await options.signer.getPublicKey();
  const restored = await restoreProgress(options.client, options.relays, pubkey);
  const merged = restored.progress ? mergeProgress(options.local, restored.progress) : options.local;
  const published = await publishProgress(options.client, options.relays, options.signer, merged);
  return {
    progress: merged,
    published: published.published,
    restored: restored.progress !== null,
    errors: [...restored.errors, ...published.errors],
  };
}
