import { PROFILE_KIND } from "./constants";
import { isHexPubkey } from "./hex";
import { verifySignedEvent } from "./schema";
import type { NostrEvent, PlayerProfile, RelayClient } from "./types";

function fallbackProfile(pubkey: string): PlayerProfile {
  return {
    pubkey,
    name: "Anonymous node",
    about: "",
    picture: null,
    nip05: null,
  };
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function parseProfileEvent(event: NostrEvent): PlayerProfile | null {
  if (event.kind !== PROFILE_KIND || !verifySignedEvent(event) || !isHexPubkey(event.pubkey)) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(event.content);
    if (typeof parsed !== "object" || parsed === null) {
      return fallbackProfile(event.pubkey);
    }
    const record = parsed as Record<string, unknown>;
    const display =
      (typeof record.display_name === "string" && record.display_name.trim()) ||
      (typeof record.displayName === "string" && record.displayName.trim()) ||
      (typeof record.name === "string" && record.name.trim()) ||
      "";
    return {
      pubkey: event.pubkey,
      name: display || "Anonymous node",
      about: typeof record.about === "string" ? record.about : "",
      picture: httpsUrl(record.picture),
      nip05: typeof record.nip05 === "string" ? record.nip05 : null,
    };
  } catch {
    return fallbackProfile(event.pubkey);
  }
}

export async function fetchProfiles(
  client: RelayClient,
  relays: readonly string[],
  pubkeys: readonly string[],
): Promise<Map<string, PlayerProfile>> {
  const profiles = new Map<string, PlayerProfile>();
  for (const pubkey of pubkeys) {
    profiles.set(pubkey, fallbackProfile(pubkey));
  }
  if (pubkeys.length === 0) {
    return profiles;
  }
  const result = await client.query(relays, {
    kinds: [PROFILE_KIND],
    authors: [...pubkeys],
  });
  const latest = new Map<string, NostrEvent>();
  for (const event of result.events) {
    const current = latest.get(event.pubkey);
    if (!current || event.created_at > current.created_at) {
      latest.set(event.pubkey, event);
    }
  }
  for (const event of latest.values()) {
    const profile = parseProfileEvent(event);
    if (profile) {
      profiles.set(profile.pubkey, profile);
    }
  }
  return profiles;
}

export { fallbackProfile };
