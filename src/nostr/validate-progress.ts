import { parseProgressContent } from "./schema";
import { emptyProgress } from "./score";
import type { PlayerProgress } from "./types";

/** Re-validate a local snapshot with the same rules used for relay events. */
export function sanitizeProgress(progress: PlayerProgress): PlayerProgress {
  const parsed = parseProgressContent(JSON.stringify(progress));
  if (!parsed.ok) {
    return emptyProgress(progress.updatedAt);
  }
  return parsed.progress;
}
