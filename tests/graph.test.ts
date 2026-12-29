import { describe, expect, it } from "vitest";
import { findPath, pathToCore } from "../src/core/graph";
import { level01 } from "../src/content/levels/level-01";
import { level02 } from "../src/content/levels/level-02";

describe("graph pathfinding", () => {
  it("finds a path from the Level 1 entry to the core", () => {
    expect(pathToCore(level01, "west")).toEqual(["west", "mid", "core"]);
  });

  it("finds paths from both Level 2 gates", () => {
    expect(pathToCore(level02, "north-gate")).toEqual([
      "north-gate",
      "junction",
      "core",
    ]);
    expect(pathToCore(level02, "south-gate")).toEqual([
      "south-gate",
      "junction",
      "core",
    ]);
  });

  it("returns null when no route exists", () => {
    const isolated = {
      ...level01,
      edges: [{ from: "west", to: "mid" }],
    };
    expect(findPath(isolated, "west", "core")).toBeNull();
  });
});
