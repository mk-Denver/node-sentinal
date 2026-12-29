import type { Event as NostrEvent, EventTemplate } from "nostr-tools/pure";
import type { Filter } from "nostr-tools/filter";

export type { Filter, NostrEvent, EventTemplate };

export type SignerMethod = "nip07" | "nip46";

export interface EventSigner {
  method: SignerMethod;
  getPublicKey(): Promise<string>;
  signEvent(template: EventTemplate): Promise<NostrEvent>;
  close(): Promise<void>;
}

export interface QueryResult {
  events: NostrEvent[];
  errors: string[];
}

export interface PublishResult {
  accepted: number;
  attempted: number;
  errors: string[];
}

export interface RelayClient {
  query(relays: readonly string[], filter: Filter): Promise<QueryResult>;
  publish(relays: readonly string[], event: NostrEvent): Promise<PublishResult>;
  close(): void;
}

export interface BestRun {
  coreHp: number;
  coreMaxHp: number;
  credits: number;
  elapsedMs: number;
  hintUsed: boolean;
  score: number;
}

export interface LevelProgress {
  attempts: number;
  wins: number;
  losses: number;
  completed: boolean;
  hintUnlocked: boolean;
  hintUsed: boolean;
  best: BestRun | null;
}

export interface PlayerProgress {
  schema: string;
  updatedAt: number;
  levels: Record<string, LevelProgress>;
}

export interface CampaignTotals {
  levelsCompleted: number;
  score: number;
  hintsUsed: number;
  attempts: number;
  wins: number;
  losses: number;
}

export interface StandingRecord {
  schema: string;
  score: number;
  levelsCompleted: number;
  hintsUsed: number;
  attempts: number;
  updatedAt: number;
}

export interface PlayerProfile {
  pubkey: string;
  name: string;
  about: string;
  picture: string | null;
  nip05: string | null;
}

export interface LeaderboardRow {
  rank: number;
  pubkey: string;
  standing: StandingRecord;
  profile: PlayerProfile;
  eventId: string;
}

export type { VerifiedResult } from "./verified";

export interface AttemptResult {
  levelId: string;
  outcome: "won" | "lost";
  coreHp: number;
  coreMaxHp: number;
  credits: number;
  elapsedMs: number;
  hintUsed: boolean;
}

export interface BunkerSession {
  bunkerPubkey: string;
  relays: string[];
  secret: string | null;
  clientSecretHex: string;
  userPubkey: string;
}

export interface SavedSignerSession {
  method: SignerMethod;
  pubkey: string;
  bunker?: BunkerSession;
}
