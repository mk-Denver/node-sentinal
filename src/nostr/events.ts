import {
  APP_ID,
  PROGRESS_D_TAG,
  PROGRESS_KIND,
  STANDING_D_TAG,
  STANDING_KIND,
} from "./constants";
import { serializeProgress, serializeStanding, standingFromProgress } from "./schema";
import type { EventTemplate, PlayerProgress } from "./types";

function baseTags(dTag: string): string[][] {
  return [
    ["d", dTag],
    ["t", APP_ID],
    ["client", APP_ID],
  ];
}

export function progressTemplate(progress: PlayerProgress, createdAt: number): EventTemplate {
  return {
    kind: PROGRESS_KIND,
    created_at: createdAt,
    tags: baseTags(PROGRESS_D_TAG),
    content: serializeProgress(progress),
  };
}

export function standingTemplate(progress: PlayerProgress, createdAt: number): EventTemplate {
  const standing = standingFromProgress(progress);
  return {
    kind: STANDING_KIND,
    created_at: createdAt,
    tags: [
      ...baseTags(STANDING_D_TAG),
      ["score", String(standing.score)],
    ],
    content: serializeStanding(standing),
  };
}
