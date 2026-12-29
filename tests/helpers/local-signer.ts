import { finalizeEvent, generateSecretKey, getPublicKey } from "nostr-tools/pure";
import type { EventSigner, EventTemplate, NostrEvent, SignerMethod } from "../../src/nostr/types";

/** In-process signer for tests. Never talks to a browser extension or public relay. */
export class LocalSigner implements EventSigner {
  readonly method: SignerMethod = "nip07";
  readonly secretKey: Uint8Array;
  readonly pubkey: string;

  constructor(secretKey = generateSecretKey()) {
    this.secretKey = secretKey;
    this.pubkey = getPublicKey(secretKey);
  }

  async getPublicKey(): Promise<string> {
    return this.pubkey;
  }

  async signEvent(template: EventTemplate): Promise<NostrEvent> {
    return finalizeEvent(template, this.secretKey);
  }

  async close(): Promise<void> {
    // Nothing to close.
  }
}
