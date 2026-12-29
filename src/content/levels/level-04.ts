import type { LevelDef } from "../../core/types";

export const level04: LevelDef = {
  id: "level-04",
  index: 4,
  name: "Heavy Packets",
  summary: "Brutes mixed into a straight lane.",
  objective: "Kill Brutes before they reach the core.",
  hint: "Brutes soak Pulse fire. Keep a Heavy Cannon on the node nearest the core.",
  difficulty: "medium",
  startingCredits: 200,
  coreHp: 10,
  allowedDefenseIds: ["pulse", "cannon"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 80, y: 270 }, placeable: false },
    { id: "post-a", kind: "relay", position: { x: 280, y: 270 }, placeable: true },
    { id: "post-b", kind: "relay", position: { x: 480, y: 270 }, placeable: true },
    { id: "post-c", kind: "relay", position: { x: 680, y: 270 }, placeable: true },
    { id: "side-n", kind: "relay", position: { x: 480, y: 140 }, placeable: true },
    { id: "side-s", kind: "relay", position: { x: 480, y: 400 }, placeable: true },
    { id: "core", kind: "core", position: { x: 860, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "post-a" },
    { from: "post-a", to: "post-b" },
    { from: "post-b", to: "post-c" },
    { from: "post-c", to: "core" },
    { from: "post-b", to: "side-n" },
    { from: "post-b", to: "side-s" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.7,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 2,
          interval: 1.6,
          delay: 1.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 4,
          interval: 1.4,
          delay: 0.3,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.6,
          delay: 0.8,
        },
      ],
    },
  ],
  winCondition: "Clear both waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
