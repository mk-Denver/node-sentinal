import type { LevelDef } from "../../core/types";

export const level02: LevelDef = {
  id: "level-02",
  index: 2,
  name: "Twin Gates",
  summary: "Two entries merge before the core.",
  objective: "Defend two entries that merge before the core.",
  hint: "Both gates feed the same junction. A turret there can cover the two lanes at once.",
  difficulty: "easy",
  startingCredits: 160,
  coreHp: 10,
  allowedDefenseIds: ["pulse"],
  nodes: [
    { id: "north-gate", kind: "entry", position: { x: 90, y: 120 }, placeable: false },
    { id: "south-gate", kind: "entry", position: { x: 90, y: 420 }, placeable: false },
    { id: "junction", kind: "relay", position: { x: 400, y: 270 }, placeable: true },
    { id: "ridge", kind: "relay", position: { x: 400, y: 140 }, placeable: true },
    { id: "core", kind: "core", position: { x: 840, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "north-gate", to: "junction" },
    { from: "south-gate", to: "junction" },
    { from: "junction", to: "ridge" },
    { from: "junction", to: "core" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "north-gate",
          count: 4,
          interval: 0.8,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "south-gate",
          count: 4,
          interval: 0.8,
          delay: 0.5,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "north-gate",
          count: 5,
          interval: 0.7,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "south-gate",
          count: 5,
          interval: 0.7,
          delay: 0.2,
        },
      ],
    },
  ],
  winCondition: "Clear both waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
