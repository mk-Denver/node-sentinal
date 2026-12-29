import { describe, expect, it } from "vitest";
import { HintBook } from "../src/core/hints";
import { level01 } from "../src/content/levels/level-01";
import { level02 } from "../src/content/levels/level-02";

describe("HintBook", () => {
  it("starts with every hint disabled", () => {
    const hints = new HintBook();
    expect(hints.isEnabled(level01.id)).toBe(false);
    expect(hints.checkHint(level01)).toBeNull();
  });

  it("stays disabled after a win with no failure", () => {
    const hints = new HintBook();
    expect(hints.isEnabled(level01.id)).toBe(false);
    expect(hints.checkHint(level01)).toBeNull();
  });

  it("enables a hint after the first failure of that level", () => {
    const hints = new HintBook();
    hints.recordFailure(level01.id);
    expect(hints.isEnabled(level01.id)).toBe(true);
    expect(hints.checkHint(level01)).toBe(level01.hint);
  });

  it("keeps the hint enabled for retries of the same level", () => {
    const hints = new HintBook();
    hints.recordFailure(level01.id);
    expect(hints.checkHint(level01)).toBe(level01.hint);
    expect(hints.checkHint(level01)).toBe(level01.hint);
  });

  it("does not enable another level's hint", () => {
    const hints = new HintBook();
    hints.recordFailure(level01.id);
    expect(hints.isEnabled(level02.id)).toBe(false);
    expect(hints.checkHint(level02)).toBeNull();
  });

  it("restores unlocks from saved ids", () => {
    const hints = new HintBook([level01.id]);
    expect(hints.isEnabled(level01.id)).toBe(true);
    expect(hints.checkHint(level01)).toBe(level01.hint);
  });
});
