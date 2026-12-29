import { generateSecretKey } from "nostr-tools/pure";
import { BunkerSigner, parseBunkerInput } from "nostr-tools/nip46";
import { SimplePool } from "nostr-tools/pool";
import type { WindowNostr } from "nostr-tools/nip07";
import { bytesToHex, hexToBytes } from "./hex";
import type { BunkerSession, EventSigner, EventTemplate, NostrEvent, SavedSignerSession } from "./types";

declare global {
  interface Window {
    nostr?: WindowNostr;
  }
}

export function hasNip07(): boolean {
  return typeof window !== "undefined" && typeof window.nostr?.getPublicKey === "function";
}

export function createNip07Signer(): EventSigner {
  return {
    method: "nip07",
    async getPublicKey() {
      if (!window.nostr) {
        throw new Error("No NIP-07 signer is available in this browser");
      }
      return window.nostr.getPublicKey();
    },
    async signEvent(template: EventTemplate) {
      if (!window.nostr) {
        throw new Error("No NIP-07 signer is available in this browser");
      }
      return window.nostr.signEvent(template);
    },
    async close() {
      // Browser extensions own their session.
    },
  };
}

class Nip46Signer implements EventSigner {
  readonly method = "nip46" as const;
  private readonly bunker: BunkerSigner;
  private readonly pool: SimplePool;

  constructor(bunker: BunkerSigner, pool: SimplePool) {
    this.bunker = bunker;
    this.pool = pool;
  }

  getPublicKey(): Promise<string> {
    return this.bunker.getPublicKey();
  }

  signEvent(template: EventTemplate): Promise<NostrEvent> {
    return this.bunker.signEvent(template);
  }

  async close(): Promise<void> {
    await this.bunker.close();
    this.pool.destroy();
  }
}

export async function connectBunker(
  input: string,
  existing?: BunkerSession,
): Promise<{ signer: EventSigner; session: BunkerSession }> {
  const pointer = await parseBunkerInput(input);
  if (!pointer) {
    throw new Error("Enter a bunker:// URI from your remote signer");
  }
  const clientSecret = existing ? hexToBytes(existing.clientSecretHex) : generateSecretKey();
  const pool = new SimplePool();
  const bunker = BunkerSigner.fromBunker(clientSecret, pointer, { pool });
  if (!existing) {
    await bunker.connect({ name: "Node Sentinel" }, ["sign_event", "get_public_key"]);
  }
  const userPubkey = await bunker.getPublicKey();
  const session: BunkerSession = {
    bunkerPubkey: pointer.pubkey,
    relays: pointer.relays,
    secret: pointer.secret,
    clientSecretHex: bytesToHex(clientSecret),
    userPubkey,
  };
  return { signer: new Nip46Signer(bunker, pool), session };
}

export async function restoreBunker(session: BunkerSession): Promise<EventSigner> {
  const pool = new SimplePool();
  const bunker = BunkerSigner.fromBunker(
    hexToBytes(session.clientSecretHex),
    {
      pubkey: session.bunkerPubkey,
      relays: session.relays,
      secret: session.secret,
    },
    { pool },
  );
  return new Nip46Signer(bunker, pool);
}

export function sessionFromBunker(session: BunkerSession): SavedSignerSession {
  return {
    method: "nip46",
    pubkey: session.userPubkey,
    bunker: session,
  };
}

export function nip07Session(pubkey: string): SavedSignerSession {
  return { method: "nip07", pubkey };
}
