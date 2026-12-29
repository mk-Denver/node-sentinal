import { describe, expect, it } from "vitest";
import { progressTemplate, standingTemplate } from "../src/nostr/events";
import { compareStandings, loadLeaderboard } from "../src/nostr/leaderboard";
import { MemoryRelay } from "../src/nostr/memory-relay";
import { mergeProgress, recordAttempt, recordHintUsed } from "../src/nostr/progress";
import { emptyProgress, scoreBestRun, totalsFor } from "../src/nostr/score";
import { parseProgressEvent, parseStandingEvent } from "../src/nostr/schema";
import { publishProgress, restoreProgress, syncProgress } from "../src/nostr/sync";
import { LocalSigner } from "./helpers/local-signer";

const RELAYS = ["memory://test"];

function failLevel01() {
  return recordAttempt(
    emptyProgress(1),
    {
      levelId: "level-01",
      outcome: "lost",
      coreHp: 0,
      coreMaxHp: 6,
      credits: 20,
      elapsedMs: 12_000,
      hintUsed: false,
    },
    9,
  );
}

function winLevel01(hintUsed: boolean) {
  const start = hintUsed ? recordHintUsed(failLevel01(), "level-01", 9) : emptyProgress(1);
  return recordAttempt(
    start,
    {
      levelId: "level-01",
      outcome: "won",
      coreHp: 6,
      coreMaxHp: 6,
      credits: 70,
      elapsedMs: 30_000,
      hintUsed,
    },
    10,
  );
}

describe("Nostr progress schema and scoring", () => {
  it("records hint use without changing the level score", () => {
    const withoutHint = winLevel01(false);
    const withHint = winLevel01(true);
    const plain = withoutHint.levels["level-01"]?.best;
    const hinted = withHint.levels["level-01"]?.best;
    expect(plain).toBeTruthy();
    expect(hinted).toBeTruthy();
    expect(plain?.hintUsed).toBe(false);
    expect(hinted?.hintUsed).toBe(true);
    expect(scoreBestRun("level-01", plain!)).toBe(scoreBestRun("level-01", hinted!));
    expect(totalsFor(withoutHint).score).toBe(totalsFor(withHint).score);
  });

  it("unlocks a hint only after a recorded failure", () => {
    const afterWin = winLevel01(false);
    expect(afterWin.levels["level-01"]?.hintUnlocked).toBe(false);
    const afterLoss = recordAttempt(
      emptyProgress(1),
      {
        levelId: "level-01",
        outcome: "lost",
        coreHp: 0,
        coreMaxHp: 6,
        credits: 20,
        elapsedMs: 12_000,
        hintUsed: false,
      },
      11,
    );
    expect(afterLoss.levels["level-01"]?.hintUnlocked).toBe(true);
    const checked = recordHintUsed(afterLoss, "level-01", 12);
    expect(checked.levels["level-01"]?.hintUsed).toBe(true);
  });

  it("does not unlock another level when one level is failed", () => {
    const afterLoss = recordAttempt(
      emptyProgress(1),
      {
        levelId: "level-01",
        outcome: "lost",
        coreHp: 0,
        coreMaxHp: 6,
        credits: 20,
        elapsedMs: 12_000,
        hintUsed: false,
      },
      11,
    );
    expect(afterLoss.levels["level-02"]?.hintUnlocked).toBeUndefined();
  });

  it("rejects implausible credits and mismatched scores", async () => {
    const signer = new LocalSigner();
    const progress = winLevel01(false);
    const event = await signer.signEvent(progressTemplate(progress, 20));
    const parsed = parseProgressEvent(event);
    expect(parsed.ok).toBe(true);

    const tampered = {
      ...event,
      content: event.content.replace('"credits":70', '"credits":9999'),
    };
    expect(parseProgressEvent(tampered).ok).toBe(false);
  });

  it("rejects events with a broken signature", async () => {
    const signer = new LocalSigner();
    const event = await signer.signEvent(progressTemplate(winLevel01(false), 20));
    const broken = { ...event, sig: "00".repeat(64) };
    expect(parseProgressEvent(broken).ok).toBe(false);
  });
});

describe("Nostr sync and leaderboard with a fake relay", () => {
  it("publishes only to the memory relay and restores on another session", async () => {
    const relay = new MemoryRelay();
    const signer = new LocalSigner();
    const local = winLevel01(true);
    const published = await publishProgress(relay, RELAYS, signer, local);
    expect(published.published).toBe(true);
    expect(relay.published.every((event) => event.pubkey === signer.pubkey)).toBe(true);

    const restored = await restoreProgress(relay, RELAYS, signer.pubkey);
    expect(restored.progress?.levels["level-01"]?.completed).toBe(true);
    expect(restored.progress?.levels["level-01"]?.best?.hintUsed).toBe(true);
    expect(restored.progress?.levels["level-01"]?.best?.score).toBe(totalsFor(local).score);
  });

  it("merges guest progress after sign-in", async () => {
    const relay = new MemoryRelay();
    const signer = new LocalSigner();
    const remote = winLevel01(false);
    await publishProgress(relay, RELAYS, signer, remote);

    const guest = recordAttempt(
      emptyProgress(2),
      {
        levelId: "level-02",
        outcome: "lost",
        coreHp: 0,
        coreMaxHp: 10,
        credits: 10,
        elapsedMs: 9_000,
        hintUsed: false,
      },
      30,
    );
    const synced = await syncProgress({ client: relay, relays: RELAYS, signer, local: guest });
    expect(synced.progress.levels["level-01"]?.completed).toBe(true);
    expect(synced.progress.levels["level-02"]?.hintUnlocked).toBe(true);
    expect(mergeProgress(guest, remote).levels["level-01"]?.wins).toBe(1);
  });

  it("keeps local progress when the fake relay fails", async () => {
    const relay = new MemoryRelay();
    relay.failPublishes = true;
    const signer = new LocalSigner();
    const local = winLevel01(false);
    const published = await publishProgress(relay, RELAYS, signer, local);
    expect(published.published).toBe(false);
    expect(local.levels["level-01"]?.completed).toBe(true);
  });

  it("ranks the leaderboard by score and ignores hint counts", async () => {
    const relay = new MemoryRelay();
    const low = new LocalSigner();
    const high = new LocalSigner();
    const lowProgress = winLevel01(false);
    const highProgress = recordAttempt(
      recordHintUsed(failLevel01(), "level-01", 9),
      {
        levelId: "level-01",
        outcome: "won",
        coreHp: 6,
        coreMaxHp: 6,
        credits: 120,
        elapsedMs: 10_000,
        hintUsed: true,
      },
      10,
    );
    await relay.publish(RELAYS, await low.signEvent(standingTemplate(lowProgress, 40)));
    await relay.publish(RELAYS, await high.signEvent(standingTemplate(highProgress, 41)));
    await relay.publish(RELAYS, await high.signEvent({
      kind: 0,
      created_at: 41,
      tags: [],
      content: JSON.stringify({ name: "High Node", picture: "https://example.com/a.png" }),
    }));

    const board = await loadLeaderboard(relay, RELAYS);
    expect(board.rows).toHaveLength(2);
    expect(board.rows[0]?.pubkey).toBe(high.pubkey);
    expect(board.rows[0]?.profile.name).toBe("High Node");
    expect(board.rows[0]?.standing.hintsUsed).toBe(1);
    expect(board.rows[1]?.standing.hintsUsed).toBe(0);
    expect(
      compareStandings(
        { pubkey: high.pubkey, standing: board.rows[0]!.standing },
        { pubkey: low.pubkey, standing: board.rows[1]!.standing },
      ),
    ).toBeLessThan(0);
  });

  it("drops standing events with impossible scores", async () => {
    const signer = new LocalSigner();
    const event = await signer.signEvent(standingTemplate(winLevel01(false), 50));
    const parsed = parseStandingEvent(event);
    expect(parsed.ok).toBe(true);
    const inflated = await signer.signEvent({
      kind: event.kind,
      created_at: 51,
      tags: event.tags,
      content: JSON.stringify({
        schema: "node-sentinel.standing.v1",
        score: 49_000,
        levelsCompleted: 1,
        hintsUsed: 0,
        attempts: 1,
        updatedAt: 51,
      }),
    });
    expect(parseStandingEvent(inflated).ok).toBe(false);
  });
});
