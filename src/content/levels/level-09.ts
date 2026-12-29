import type { LevelDef } from "../../core/types";

export const level09: LevelDef = {
  id: "level-09",
  index: 9,
  name: "Night Swarm",
  summary: "Dense Sprinter packs on a wide corridor.",
  objective: "Break up dense Sprinter packs.",
  hint: "Swarms bunch up on the long middle edge. A Burst Node there can hit several attackers at once.",
  difficulty: "hard",
  startingCredits: 260,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon", "burst"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 70, y: 270 }, placeable: false },
    { id: "left", kind: "relay", position: { x: 240, y: 270 }, placeable: true },
    { id: "mid", kind: "relay", position: { x: 480, y: 270 }, placeable: true },
    { id: "right", kind: "relay", position: { x: 720, y: 270 }, placeable: true },
    { id: "up", kind: "relay", position: { x: 480, y: 140 }, placeable: true },
    { id: "down", kind: "relay", position: { x: 480, y: 400 }, placeable: true },
    { id: "core", kind: "core", position: { x: 880, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "left" },
    { from: "left", to: "mid" },
    { from: "mid", to: "right" },
    { from: "right", to: "core" },
    { from: "mid", to: "up" },
    { from: "mid", to: "down" },
    { from: "left", to: "up" },
    { from: "right", to: "down" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 12,
          interval: 0.35,
          delay: 0.2,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 14,
          interval: 0.3,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 2,
          interval: 1.4,
          delay: 1.5,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 16,
          interval: 0.28,
          delay: 0.2,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 12,
          interval: 0.3,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 3,
          interval: 1.2,
          delay: 0.8,
        },
      ],
    },
  ],
  winCondition: "Clear four waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
