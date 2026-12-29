import { VERIFIED_KIND } from "./constants";
import { compareStandings } from "./rank";
import { fetchProfiles, fallbackProfile } from "./profile";
import { parseVerifiedEvent, standingFromVerified } from "./verified";
import type { LeaderboardRow, RelayClient } from "./types";
import type { VerifiedResult as ParsedVerified } from "./verified";

export { compareStandings };

export async function loadLeaderboard(
  client: RelayClient,
  relays: readonly string[],
  verifierPubkeys: readonly string[],
  options: { followed?: readonly string[] } = {},
): Promise<{ rows: LeaderboardRow[]; errors: string[] }> {
  if (verifierPubkeys.length === 0) {
    return { rows: [], errors: ["No verifier pubkey is configured"] };
  }
  const result = await client.query(relays, {
    kinds: [VERIFIED_KIND],
    authors: [...verifierPubkeys],
    limit: 500,
  });
  const byPlayer = new Map<string, ParsedVerified[]>();
  for (const event of result.events) {
    const parsed = parseVerifiedEvent(event, verifierPubkeys);
    if (!parsed) {
      continue;
    }
    if (options.followed && options.followed.length > 0 && !options.followed.includes(parsed.player)) {
      continue;
    }
    const list = byPlayer.get(parsed.player) ?? [];
    list.push(parsed);
    byPlayer.set(parsed.player, list);
  }
  const ranked = [...byPlayer.entries()]
    .map(([pubkey, results]) => ({
      pubkey,
      standing: standingFromVerified(results, Math.max(...results.map((entry) => entry.updatedAt))),
      eventId: results[0]?.runId ?? pubkey,
    }))
    .filter((entry) => entry.standing.levelsCompleted > 0)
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
