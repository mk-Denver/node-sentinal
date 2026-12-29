import { matchFilter } from "nostr-tools/filter";
import { PROGRESS_KIND, STANDING_KIND } from "./constants";
import { verifySignedEvent } from "./schema";
import type { Filter, NostrEvent, PublishResult, QueryResult, RelayClient } from "./types";

function replaceKey(event: NostrEvent): string | null {
  if (event.kind === PROGRESS_KIND || event.kind === STANDING_KIND || (event.kind >= 30000 && event.kind < 40000)) {
    const dTag = event.tags.find((tag) => tag[0] === "d")?.[1] ?? "";
    return `${event.kind}:${event.pubkey}:${dTag}`;
  }
  if (event.kind === 0 || (event.kind >= 10000 && event.kind < 20000)) {
    return `${event.kind}:${event.pubkey}:`;
  }
  return null;
}

/** In-memory relay used by tests. Never opens a network socket. */
export class MemoryRelay implements RelayClient {
  readonly events: NostrEvent[] = [];
  failQueries = false;
  failPublishes = false;
  published: NostrEvent[] = [];

  async query(_relays: readonly string[], filter: Filter): Promise<QueryResult> {
    if (this.failQueries) {
      return { events: [], errors: ["Memory relay query failed"] };
    }
    const matched = this.events.filter((event) => matchFilter(filter, event));
    matched.sort((a, b) => b.created_at - a.created_at || a.id.localeCompare(b.id));
    const limit = filter.limit ?? matched.length;
    return { events: matched.slice(0, limit), errors: [] };
  }

  async publish(_relays: readonly string[], event: NostrEvent): Promise<PublishResult> {
    if (this.failPublishes) {
      return { accepted: 0, attempted: 1, errors: ["Memory relay publish failed"] };
    }
    if (!verifySignedEvent(event)) {
      return { accepted: 0, attempted: 1, errors: ["Rejected unsigned or invalid event"] };
    }
    const key = replaceKey(event);
    if (key) {
      const index = this.events.findIndex((entry) => replaceKey(entry) === key);
      if (index >= 0) {
        const current = this.events[index];
        if (current && (current.created_at > event.created_at || (current.created_at === event.created_at && current.id < event.id))) {
          return { accepted: 1, attempted: 1, errors: [] };
        }
        this.events.splice(index, 1);
      }
    }
    this.events.push(event);
    this.published.push(event);
    return { accepted: 1, attempted: 1, errors: [] };
  }

  close(): void {
    // No sockets to close.
  }
}
