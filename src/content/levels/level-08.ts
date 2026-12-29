import type { LevelDef } from "../../core/types";

export const level08: LevelDef = {
  id: "level-08",
  index: 8,
  name: "Shield Line",
  summary: "Shielded units take reduced damage.",
  objective: "Handle Shielded units that take reduced damage.",
  hint: "Shielded units take reduced damage. Slow them first, then focus Heavy Cannon fire.",
  difficulty: "hard",
  startingCredits: 240,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 70, y: 270 }, placeable: false },
    { id: "post-1", kind: "relay", position: { x: 250, y: 270 }, placeable: true },
    { id: "post-2", kind: "relay", position: { x: 450, y: 270 }, placeable: true },
    { id: "post-3", kind: "relay", position: { x: 650, y: 270 }, placeable: true },
    { id: "high-n", kind: "relay", position: { x: 450, y: 120 }, placeable: true },
    { id: "high-s", kind: "relay", position: { x: 450, y: 420 }, placeable: true },
    { id: "core", kind: "core", position: { x: 860, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "post-1" },
    { from: "post-1", to: "post-2" },
    { from: "post-2", to: "post-3" },
    { from: "post-3", to: "core" },
    { from: "post-2", to: "high-n" },
    { from: "post-2", to: "high-s" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.6,
          delay: 0.2,
        },
        {
          attackerTypeId: "shielded",
          entryNodeId: "west",
          count: 3,
          interval: 1.1,
          delay: 1,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "shielded",
          entryNodeId: "west",
          count: 5,
          interval: 0.9,
          delay: 0.3,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.55,
          delay: 0.6,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "shielded",
          entryNodeId: "west",
          count: 6,
          interval: 0.8,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 2,
          interval: 1.5,
          delay: 1.2,
        },
      ],
    },
  ],
  winCondition: "Clear three waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
