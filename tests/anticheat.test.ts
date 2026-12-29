import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateSecretKey, getPublicKey } from "nostr-tools/pure";
import { CATALOGS } from "../src/content/catalog";
import { level01 } from "../src/content/levels/level-01";
import { replayRun } from "../src/core/replay";
import { applySeed } from "../src/core/seed";
import type { RunInput } from "../src/core/inputs";
import { loadLeaderboard } from "../src/nostr/leaderboard";
import { MemoryRelay } from "../src/nostr/memory-relay";
import { standingTemplate } from "../src/nostr/events";
import { AUTH_KIND, parseVerifiedEvent, VERIFIED_KIND } from "../src/nostr/verified";
import { APP_ID } from "../src/nostr/constants";
import { VerifierEngine } from "../src/verifier/engine";
import type { VerifierConfig } from "../src/verifier/config";
import { LocalSigner } from "./helpers/local-signer";
import { emptyProgress } from "../src/nostr/score";
import { recordAttempt } from "../src/nostr/progress";

const RELAYS = ["memory://test"];
const WIN_TAPE: RunInput[] = [
  { tick: 0, type: "place", nodeId: "mid", defenseId: "pulse" },
  { tick: 1, type: "wave" },
];

function config(secret = generateSecretKey()): VerifierConfig {
  return {
    host: "127.0.0.1",
    port: 8787,
    secretKey: secret,
    pubkey: getPublicKey(secret),
    relays: RELAYS,
    powDifficulty: 0,
    wotMode: "off",
    allowlist: [],
    trustRoot: null,
    minPlaceGapMs: 40,
    maxTickLead: 8,
    dataDir: mkdtempSync(join(tmpdir(), "ns-flags-")),
  };
}

async function authFor(engine: VerifierEngine, signer: LocalSigner, levelId: string) {
  const challenge = engine.issueChallenge(signer.pubkey);
  return signer.signEvent({
    kind: AUTH_KIND,
    created_at: Math.floor(Date.now() / 1000),
    tags: [
      ["challenge", challenge.nonce],
      ["level", levelId],
    ],
    content: "node-sentinel ranked run",
  });
}

describe("deterministic replay and seeds", () => {
  it("replays the same inputs to the same Level 1 win", () => {
    const first = replayRun({ level: level01, catalogs: CATALOGS, seed: "seed-a", inputs: WIN_TAPE });
    const second = replayRun({ level: level01, catalogs: CATALOGS, seed: "seed-a", inputs: WIN_TAPE });
    expect(first.ok && first.snapshot.phase).toBe("won");
    expect(second.ok && second.snapshot.coreHp).toBe(first.ok ? first.snapshot.coreHp : -1);
  });

  it("changes spawn timing across seeds while keeping Level 1 fair", () => {
    const a = applySeed(level01, "fair-seed-one");
    const b = applySeed(level01, "fair-seed-two");
    expect(a.waves[0]?.spawns[0]?.interval).not.toBe(b.waves[0]?.spawns[0]?.interval);
    const winA = replayRun({ level: level01, catalogs: CATALOGS, seed: "fair-seed-one", inputs: WIN_TAPE });
    const winB = replayRun({ level: level01, catalogs: CATALOGS, seed: "fair-seed-two", inputs: WIN_TAPE });
    expect(winA.ok && winA.snapshot.phase).toBe("won");
    expect(winB.ok && winB.snapshot.phase).toBe("won");
  });

  it("rejects a replay whose inputs do not match the claimed win", () => {
    const forged = replayRun({
      level: level01,
      catalogs: CATALOGS,
      seed: "seed-a",
      inputs: [{ tick: 0, type: "wave" }],
    });
    expect(forged.ok && forged.snapshot.phase).toBe("lost");
  });
});

describe("verifier anti-cheat", () => {
  it("rejects a reused auth challenge and a finished run secret", async () => {
    const relay = new MemoryRelay();
    const verifier = config();
    const engine = new VerifierEngine(verifier, relay);
    const player = new LocalSigner();
    const auth = await authFor(engine, player, "level-01");
    const started = engine.startRun({ pubkey: player.pubkey, levelId: "level-01", auth });
    expect(() => engine.startRun({ pubkey: player.pubkey, levelId: "level-01", auth })).toThrow(/Challenge/);
    engine.recordInput(started.runId, started.runSecret, WIN_TAPE[0], started.startedAt + 10);
    engine.recordInput(started.runId, started.runSecret, WIN_TAPE[1], started.startedAt + 80);
    await engine.finishRun(started.runId, started.runSecret, WIN_TAPE, started.startedAt + 20_000);
    await expect(engine.finishRun(started.runId, started.runSecret, WIN_TAPE)).rejects.toThrow(/already finished/);
  });

  it("rejects inputs that claim a future tick", async () => {
    const engine = new VerifierEngine(config(), new MemoryRelay());
    const player = new LocalSigner();
    const started = engine.startRun({
      pubkey: player.pubkey,
      levelId: "level-01",
      auth: await authFor(engine, player, "level-01"),
    });
    expect(() =>
      engine.recordInput(started.runId, started.runSecret, { tick: 400, type: "wave" }, started.startedAt + 20),
    ).toThrow(/ahead of server time/);
  });

  it("flags a finish whose inputs do not match the live log", async () => {
    const engine = new VerifierEngine(config(), new MemoryRelay());
    const player = new LocalSigner();
    const started = engine.startRun({
      pubkey: player.pubkey,
      levelId: "level-01",
      auth: await authFor(engine, player, "level-01"),
    });
    engine.recordInput(started.runId, started.runSecret, WIN_TAPE[0], started.startedAt + 10);
    engine.recordInput(started.runId, started.runSecret, WIN_TAPE[1], started.startedAt + 80);
    const finished = await engine.finishRun(
      started.runId,
      started.runSecret,
      [{ tick: 0, type: "wave" }],
      started.startedAt + 20_000,
    );
    expect(finished.flagged).toBe(true);
    expect(engine.flags.flags[0]?.reason).toMatch(/live move log/);
  });

  it("publishes a verifier-signed result for a legal replay", async () => {
    const relay = new MemoryRelay();
    const verifier = config();
    const engine = new VerifierEngine(verifier, relay);
    const player = new LocalSigner();
    const started = engine.startRun({
      pubkey: player.pubkey,
      levelId: "level-01",
      auth: await authFor(engine, player, "level-01"),
    });
    engine.recordInput(started.runId, started.runSecret, WIN_TAPE[0], started.startedAt + 10);
    engine.recordInput(started.runId, started.runSecret, WIN_TAPE[1], started.startedAt + 80);
    const finished = await engine.finishRun(started.runId, started.runSecret, WIN_TAPE, started.startedAt + 25_000);
    expect(finished.accepted).toBe(true);
    expect(finished.event?.pubkey).toBe(verifier.pubkey);
    expect(parseVerifiedEvent(finished.event!, [verifier.pubkey])?.player).toBe(player.pubkey);
    const board = await loadLeaderboard(relay, RELAYS, [verifier.pubkey]);
    expect(board.rows).toHaveLength(1);
    expect(board.rows[0]?.pubkey).toBe(player.pubkey);
  });

  it("ignores unsigned, foreign, and player-forged leaderboard events", async () => {
    const relay = new MemoryRelay();
    const verifier = new LocalSigner();
    const stranger = new LocalSigner();
    const player = new LocalSigner();
    const forged = await player.signEvent(
      standingTemplate(
        recordAttempt(
          emptyProgress(1),
          {
            levelId: "level-01",
            outcome: "won",
            coreHp: 6,
            coreMaxHp: 6,
            credits: 70,
            elapsedMs: 10_000,
            hintUsed: false,
          },
          10,
        ),
        40,
      ),
    );
    await relay.publish(RELAYS, forged);
    const foreign = await stranger.signEvent({
      kind: VERIFIED_KIND,
      created_at: 50,
      tags: [
        ["d", `${APP_ID}:verified:v1:${player.pubkey}:level-01`],
        ["t", APP_ID],
        ["p", player.pubkey],
      ],
      content: JSON.stringify({
        schema: "node-sentinel.verified.v1",
        player: player.pubkey,
        levelId: "level-01",
        seed: "0123456789abcdef",
        runId: "run",
        score: 900,
        coreHp: 6,
        coreMaxHp: 6,
        credits: 70,
        elapsedMs: 10_000,
        hintUsed: false,
        inputsHash: "abc",
        updatedAt: 50,
      }),
    });
    await relay.publish(RELAYS, foreign);
    const unsigned = { ...foreign, sig: "00".repeat(64), pubkey: verifier.pubkey };
    await relay.publish(RELAYS, unsigned);
    const board = await loadLeaderboard(relay, RELAYS, [verifier.pubkey]);
    expect(board.rows).toHaveLength(0);
  });

  it("rejects a wrong seed by producing a different replay than the issued seed", () => {
    const issued = replayRun({ level: level01, catalogs: CATALOGS, seed: "issued-seed-value", inputs: WIN_TAPE });
    const wrong = replayRun({ level: level01, catalogs: CATALOGS, seed: "other-seed-value!", inputs: WIN_TAPE });
    expect(issued.ok && wrong.ok).toBe(true);
    const issuedSpawn = applySeed(level01, "issued-seed-value").waves[0]?.spawns[0]?.interval;
    const wrongSpawn = applySeed(level01, "other-seed-value!").waves[0]?.spawns[0]?.interval;
    expect(issuedSpawn).not.toBe(wrongSpawn);
  });
});
