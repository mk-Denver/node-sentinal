import { SimplePool } from "nostr-tools/pool";
import type { EventTemplate, VerifiedEvent } from "nostr-tools/pure";
import { PUBLISH_TIMEOUT_MS, QUERY_TIMEOUT_MS } from "./constants";
import type { Filter, NostrEvent, PublishResult, QueryResult, RelayClient } from "./types";

export type AuthSigner = (template: EventTemplate) => Promise<VerifiedEvent>;

function uniqueEvents(events: NostrEvent[]): NostrEvent[] {
  const byId = new Map<string, NostrEvent>();
  for (const event of events) {
    byId.set(event.id, event);
  }
  return [...byId.values()];
}

export class PoolRelayClient implements RelayClient {
  private readonly pool: SimplePool;
  private authSigner: AuthSigner | null = null;

  constructor() {
    this.pool = new SimplePool();
  }

  setAuthSigner(signer: AuthSigner | null): void {
    this.authSigner = signer;
  }

  async query(relays: readonly string[], filter: Filter): Promise<QueryResult> {
    if (relays.length === 0) {
      return { events: [], errors: ["No relays configured"] };
    }
    const events: NostrEvent[] = [];
    const errors: string[] = [];
    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = (): void => {
        if (settled) {
          return;
        }
        settled = true;
        resolve();
      };
      const timer = setTimeout(finish, QUERY_TIMEOUT_MS);
      try {
        this.pool.subscribeMany([...relays], filter, {
          onevent(event) {
            events.push(event);
          },
          oneose() {
            clearTimeout(timer);
            finish();
          },
          onclose(reasons) {
            for (const entry of reasons) {
              if (entry.reason) {
                errors.push(`${entry.url}: ${entry.reason}`);
              }
            }
          },
          onauth: this.authSigner
            ? async (template) => this.authSigner!(template)
            : undefined,
          maxWait: QUERY_TIMEOUT_MS,
        });
      } catch (error) {
        errors.push(error instanceof Error ? error.message : "Relay query failed");
        clearTimeout(timer);
        finish();
      }
    });
    return { events: uniqueEvents(events), errors };
  }

  async publish(relays: readonly string[], event: NostrEvent): Promise<PublishResult> {
    if (relays.length === 0) {
      return { accepted: 0, attempted: 0, errors: ["No relays configured"] };
    }
    const errors: string[] = [];
    let accepted = 0;
    const pubs = this.pool.publish([...relays], event, {
      onauth: this.authSigner
        ? async (template) => this.authSigner!(template)
        : undefined,
      maxWait: PUBLISH_TIMEOUT_MS,
    });
    const results = await Promise.allSettled(pubs);
    for (const result of results) {
      if (result.status === "fulfilled") {
        accepted += 1;
      } else {
        errors.push(result.reason instanceof Error ? result.reason.message : "Publish failed");
      }
    }
    return { accepted, attempted: relays.length, errors };
  }

  close(): void {
    this.pool.destroy();
  }
}

export function normalizeRelayUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "wss:" && url.protocol !== "ws:") {
      return null;
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export function parseRelayList(raw: string): string[] {
  const urls = raw
    .split(/[\s,]+/)
    .map((entry) => normalizeRelayUrl(entry))
    .filter((entry): entry is string => entry !== null);
  return [...new Set(urls)];
}
