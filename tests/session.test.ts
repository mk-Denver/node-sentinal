import { describe, expect, it } from "vitest";
import { CATALOGS } from "../src/content/catalog";
import { level01 } from "../src/content/levels/level-01";
import { GameSession } from "../src/core/session";
import type { LevelDef } from "../src/core/types";

function tickUntilSettled(session: GameSession, maxSeconds = 40): void {
  const step = 0.05;
  let elapsed = 0;
  while (elapsed < maxSeconds) {
    const phase = session.snapshot().phase;
    if (phase === "won" || phase === "lost" || phase === "prep") {
      return;
    }
    session.tick(step);
    elapsed += step;
  }
}

const leakLevel: LevelDef = {
  ...level01,
  id: "test-leak",
  startingCredits: 0,
  coreHp: 1,
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 1,
          interval: 0.1,
          delay: 0,
        },
      ],
    },
  ],
};

describe("GameSession", () => {
  it("places a defense and spends credits", () => {
    const session = new GameSession(level01, CATALOGS);
    const result = session.placeDefense("mid", "pulse");
    expect(result.ok).toBe(true);
    expect(session.snapshot().credits).toBe(level01.startingCredits - 50);
    expect(session.snapshot().defenses).toHaveLength(1);
  });

  it("rejects placement on a non-placeable node", () => {
    const session = new GameSession(level01, CATALOGS);
    const result = session.placeDefense("core", "pulse");
    expect(result.ok).toBe(false);
    expect(session.snapshot().defenses).toHaveLength(0);
  });

  it("lets an undefended attacker leak and lose the level", () => {
    const session = new GameSession(leakLevel, CATALOGS);
    expect(session.startWave().ok).toBe(true);
    tickUntilSettled(session);
    expect(session.snapshot().phase).toBe("lost");
    expect(session.snapshot().coreHp).toBe(0);
  });

  it("lets a covering turret win Level 1", () => {
    const session = new GameSession(level01, CATALOGS);
    expect(session.placeDefense("mid", "pulse").ok).toBe(true);
    expect(session.startWave().ok).toBe(true);
    tickUntilSettled(session);
    expect(session.snapshot().phase).toBe("won");
    expect(session.snapshot().coreHp).toBe(level01.coreHp);
  });

  it("lets an undefended Level 1 fail so the hint can unlock", () => {
    const session = new GameSession(level01, CATALOGS);
    expect(session.startWave().ok).toBe(true);
    tickUntilSettled(session);
    expect(session.snapshot().phase).toBe("lost");
  });
});
