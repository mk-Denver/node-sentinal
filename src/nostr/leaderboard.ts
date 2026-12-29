import { STANDING_D_TAG, STANDING_KIND } from "./constants";
import { fetchProfiles, fallbackProfile } from "./profile";
import { parseStandingEvent } from "./schema";
import type { LeaderboardRow, NostrEvent, RelayClient, StandingRecord } from "./types";

export function compareStandings(
  left: { standing: StandingRecord; pubkey: string },
  right: { standing: StandingRecord; pubkey: string },
): number {
  if (left.standing.score !== right.standing.score) {
    return right.standing.score - left.standing.score;
  }
  if (left.standing.levelsCompleted !== right.standing.levelsCompleted) {
    return right.standing.levelsCompleted - left.standing.levelsCompleted;
  }
  return left.pubkey.localeCompare(right.pubkey);
}

export function latestStandingByAuthor(events: readonly NostrEvent[]): Map<string, { event: NostrEvent; standing: StandingRecord }> {
  const latest = new Map<string, { event: NostrEvent; standing: StandingRecord }>();
  for (const event of events) {
    const parsed = parseStandingEvent(event);
    if (!parsed.ok) {
      continue;
    }
    const current = latest.get(event.pubkey);
    if (
      !current ||
      event.created_at > current.event.created_at ||
      (event.created_at === current.event.created_at && event.id < current.event.id)
    ) {
      latest.set(event.pubkey, { event, standing: parsed.standing });
    }
  }
  return latest;
}

export async function loadLeaderboard(
  client: RelayClient,
  relays: readonly string[],
): Promise<{ rows: LeaderboardRow[]; errors: string[] }> {
  const result = await client.query(relays, {
    kinds: [STANDING_KIND],
    "#d": [STANDING_D_TAG],
    limit: 200,
  });
  const latest = latestStandingByAuthor(result.events);
  const ranked = [...latest.entries()]
    .map(([pubkey, entry]) => ({ pubkey, standing: entry.standing, eventId: entry.event.id }))
    .sort(compareStandings);
  const profiles = await fetchProfiles(
    client,
    relays,
    ranked.map((entry) => entry.pubkey),
  );
  const rows: LeaderboardRow[] = ranked.map((entry, index) => ({
    rank: index + 1,
    pubkey: entry.pubkey,
    standing: entry.standing,
    profile: profiles.get(entry.pubkey) ?? fallbackProfile(entry.pubkey),
    eventId: entry.eventId,
  }));
  return { rows, errors: result.errors };
}
