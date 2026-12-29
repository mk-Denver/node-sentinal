import { createHash, randomBytes } from "node:crypto";
import { finalizeEvent, verifyEvent } from "nostr-tools/pure";
import { getPow } from "nostr-tools/nip13";
import { CATALOGS } from "../content/catalog";
import { getLevel } from "../content/levels";
import { isRunInput, serializeInputs, type RunInput } from "../core/inputs";
import { replayRun } from "../core/replay";
import { TICK_MS } from "../core/tick";
import { APP_ID } from "../nostr/constants";
import { scoreBestRun } from "../nostr/score";
import { AUTH_KIND, VERIFIED_KIND, VERIFIED_SCHEMA, verifiedDTag } from "../nostr/verified";
import type { NostrEvent, RelayClient } from "../nostr/types";
import type { VerifierConfig } from "./config";
import { FlagBook } from "./flags";

interface LiveRun {
  runId: string;
  runSecret: string;
  player: string;
  levelId: string;
  seed: string;
  startedAt: number;
  inputs: RunInput[];
  lastPlaceAt: number;
  finished: boolean;
}

export interface StartResult {
  runId: string;
  runSecret: string;
  seed: string;
  startedAt: number;
  tickMs: number;
}

export class VerifierEngine {
  private readonly runs = new Map<string, LiveRun>();
  private readonly usedSeeds = new Set<string>();
  private readonly challenges = new Map<string, { nonce: string; expires: number }>();
  readonly flags: FlagBook;

  constructor(
    private readonly config: VerifierConfig,
    private readonly relays: RelayClient,
    flags?: FlagBook,
  ) {
    this.flags = flags ?? new FlagBook(config.dataDir);
  }

  issueChallenge(pubkey: string): { nonce: string; expires: number } {
    const nonce = randomBytes(16).toString("hex");
    const expires = Date.now() + 5 * 60 * 1000;
    this.challenges.set(pubkey, { nonce, expires });
    return { nonce, expires };
  }

  startRun(options: { pubkey: string; levelId: string; auth: NostrEvent }): StartResult {
    this.assertAuth(options.pubkey, options.levelId, options.auth);
    getLevel(options.levelId);
    const seed = randomBytes(16).toString("hex");
    if (this.usedSeeds.has(seed)) {
      throw new Error("Seed collision");
    }
    this.usedSeeds.add(seed);
    const run: LiveRun = {
      runId: randomBytes(12).toString("hex"),
      runSecret: randomBytes(16).toString("hex"),
      player: options.pubkey,
      levelId: options.levelId,
      seed,
      startedAt: Date.now(),
      inputs: [],
      lastPlaceAt: 0,
      finished: false,
    };
    this.runs.set(run.runId, run);
    this.challenges.delete(options.pubkey);
    return {
      runId: run.runId,
      runSecret: run.runSecret,
      seed: run.seed,
      startedAt: run.startedAt,
      tickMs: TICK_MS,
    };
  }

  recordInput(runId: string, runSecret: string, input: unknown, now = Date.now()): void {
    const run = this.requireRun(runId, runSecret);
    if (!isRunInput(input)) {
      throw new Error("Input shape is invalid");
    }
    this.assertTiming(run, input, now);
    run.inputs.push(input);
    if (input.type === "place") {
      run.lastPlaceAt = now;
    }
  }

  async finishRun(
    runId: string,
    runSecret: string,
    claimedInputs: unknown,
    now = Date.now(),
  ): Promise<{ accepted: boolean; flagged: boolean; reason?: string; score?: number; event?: NostrEvent }> {
    const run = this.requireRun(runId, runSecret);
    run.finished = true;
    if (!Array.isArray(claimedInputs) || claimedInputs.some((entry) => !isRunInput(entry))) {
      return this.flag(run, "Finish payload inputs are invalid");
    }
    if (serializeInputs(claimedInputs) !== serializeInputs(run.inputs)) {
      return this.flag(run, "Submitted inputs do not match the live move log");
    }
    const replay = replayRun({
      level: getLevel(run.levelId),
      catalogs: CATALOGS,
      seed: run.seed,
      inputs: run.inputs,
    });
    if (!replay.ok) {
      return this.flag(run, replay.reason);
    }
    const similar = this.flags.similarAcrossAccounts(run.player, run.levelId, run.inputs);
    if (similar) {
      this.flags.remember(run.player, run.levelId, run.inputs);
      return this.flag(run, similar);
    }
    this.flags.remember(run.player, run.levelId, run.inputs);
    if (replay.snapshot.phase !== "won") {
      return { accepted: true, flagged: false, score: 0 };
    }
    const wot = await this.checkWot(run.player);
    if (wot) {
      return this.flag(run, wot);
    }
    const elapsedMs = Math.round(replay.snapshot.elapsed * 1000);
    const wallMs = now - run.startedAt;
    if (wallMs + 750 < elapsedMs) {
      return this.flag(run, "Combat time is ahead of server time");
    }
    const score = scoreBestRun(run.levelId, {
      coreHp: replay.snapshot.coreHp,
      coreMaxHp: replay.snapshot.coreMaxHp,
      credits: replay.snapshot.credits,
      elapsedMs,
      hintUsed: replay.hintUsed,
      score: 0,
    });
    const event = finalizeEvent(
      {
        kind: VERIFIED_KIND,
        created_at: Math.floor(now / 1000),
        tags: [
          ["d", verifiedDTag(run.player, run.levelId)],
          ["t", APP_ID],
          ["client", APP_ID],
          ["p", run.player],
        ],
        content: JSON.stringify({
          schema: VERIFIED_SCHEMA,
          player: run.player,
          levelId: run.levelId,
          seed: run.seed,
          runId: run.runId,
          score,
          coreHp: replay.snapshot.coreHp,
          coreMaxHp: replay.snapshot.coreMaxHp,
          credits: replay.snapshot.credits,
          elapsedMs,
          hintUsed: replay.hintUsed,
          inputsHash: createHash("sha256").update(serializeInputs(run.inputs)).digest("hex"),
          updatedAt: Math.floor(now / 1000),
        }),
      },
      this.config.secretKey,
    );
    if (this.config.relays.length > 0) {
      await this.relays.publish(this.config.relays, event);
    }
    return { accepted: true, flagged: false, score, event };
  }

  private flag(run: LiveRun, reason: string): { accepted: boolean; flagged: boolean; reason: string } {
    this.flags.add({
      runId: run.runId,
      player: run.player,
      levelId: run.levelId,
      reason,
      at: Date.now(),
    });
    return { accepted: false, flagged: true, reason };
  }

  private requireRun(runId: string, runSecret: string): LiveRun {
    const run = this.runs.get(runId);
    if (!run || run.runSecret !== runSecret) {
      throw new Error("Unknown or unauthorized run");
    }
    if (run.finished) {
      throw new Error("Run is already finished");
    }
    return run;
  }

  private assertAuth(pubkey: string, levelId: string, auth: NostrEvent): void {
    if (!verifyEvent(auth) || auth.pubkey !== pubkey || auth.kind !== AUTH_KIND) {
      throw new Error("Run auth signature is invalid");
    }
    const challenge = this.challenges.get(pubkey);
    if (!challenge || challenge.expires < Date.now()) {
      throw new Error("Challenge is missing or expired");
    }
    const nonce = auth.tags.find((tag) => tag[0] === "challenge")?.[1];
    const level = auth.tags.find((tag) => tag[0] === "level")?.[1];
    if (nonce !== challenge.nonce || level !== levelId) {
      throw new Error("Challenge or level does not match");
    }
    if (this.config.powDifficulty > 0 && getPow(auth.id) < this.config.powDifficulty) {
      throw new Error("Auth event does not meet the proof-of-work difficulty");
    }
  }

  private assertTiming(run: LiveRun, input: RunInput, now: number): void {
    const elapsed = now - run.startedAt;
    const serverTick = Math.floor(elapsed / TICK_MS);
    if (input.tick > serverTick + this.config.maxTickLead) {
      throw new Error("Input tick is ahead of server time");
    }
    if (elapsed + 250 < input.tick * TICK_MS) {
      throw new Error("Input arrived too early for the claimed tick");
    }
    if (input.type === "place" && run.lastPlaceAt > 0 && now - run.lastPlaceAt < this.config.minPlaceGapMs) {
      this.flags.add({
        runId: run.runId,
        player: run.player,
        levelId: run.levelId,
        reason: "Placement timing is faster than the configured human gap",
        at: now,
      });
      throw new Error("Placement timing is inhuman");
    }
    const last = run.inputs[run.inputs.length - 1];
    if (last && input.tick < last.tick) {
      throw new Error("Input tick moved backwards");
    }
  }

  private async checkWot(player: string): Promise<string | null> {
    if (this.config.wotMode === "off") {
      return null;
    }
    if (this.config.wotMode === "allowlist") {
      return this.config.allowlist.includes(player) ? null : "Player is not on the ranked allowlist";
    }
    if (!this.config.trustRoot) {
      return "Trust root is not configured";
    }
    if (this.config.allowlist.includes(player) || player === this.config.trustRoot) {
      return null;
    }
    const follows = await this.relays.query(this.config.relays, {
      kinds: [3],
      authors: this.config.wotMode === "trust-root" ? [player] : [this.config.trustRoot],
    });
    const latest = follows.events.sort((a, b) => b.created_at - a.created_at)[0];
    const needed = this.config.wotMode === "trust-root" ? this.config.trustRoot : player;
    const ok = latest?.tags.some((tag) => tag[0] === "p" && tag[1] === needed);
    return ok ? null : "Player is outside the configured web of trust";
  }
}
