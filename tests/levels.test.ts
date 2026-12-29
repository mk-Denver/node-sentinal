import { describe, expect, it } from "vitest";
import { CATALOGS } from "../src/content/catalog";
import { LEVELS } from "../src/content/levels";
import { validateLevel } from "../src/core/validate";

describe("campaign levels", () => {
  it("ships all ten documented levels", () => {
    expect(LEVELS).toHaveLength(10);
    expect(LEVELS.map((level) => level.id)).toEqual([
      "level-01",
      "level-02",
      "level-03",
      "level-04",
      "level-05",
      "level-06",
      "level-07",
      "level-08",
      "level-09",
      "level-10",
    ]);
  });

  it("gives every level a unique index, a hint, and valid data", () => {
    const indexes = new Set<number>();
    for (const level of LEVELS) {
      expect(level.hint.trim().length).toBeGreaterThan(0);
      expect(indexes.has(level.index)).toBe(false);
      indexes.add(level.index);
      expect(validateLevel(level, CATALOGS)).toEqual([]);
    }
  });
});
