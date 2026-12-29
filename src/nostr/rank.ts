import type { StandingRecord } from "./types";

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
