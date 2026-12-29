import type { LevelDef } from "../../core/types";

export const level10: LevelDef = {
  id: "level-10",
  index: 10,
  name: "Core Siege",
  summary: "Every attacker type across a full mesh.",
  objective: "Survive the mixed finale.",
  hint: "Save some credits for the last two waves. The Shielded units and Brutes arrive after the swarm.",
  difficulty: "finale",
  startingCredits: 280,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon", "burst"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 70, y: 270 }, placeable: false },
    { id: "north", kind: "entry", position: { x: 400, y: 70 }, placeable: false },
    { id: "south", kind: "entry", position: { x: 400, y: 470 }, placeable: false },
    { id: "relay-w", kind: "relay", position: { x: 240, y: 270 }, placeable: true },
    { id: "relay-c", kind: "relay", position: { x: 400, y: 270 }, placeable: true },
    { id: "relay-ne", kind: "relay", position: { x: 560, y: 180 }, placeable: true },
    { id: "relay-se", kind: "relay", position: { x: 560, y: 360 }, placeable: true },
    { id: "relay-e", kind: "relay", position: { x: 720, y: 270 }, placeable: true },
    { id: "core", kind: "core", position: { x: 880, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "relay-w" },
    { from: "relay-w", to: "relay-c" },
    { from: "north", to: "relay-c" },
    { from: "south", to: "relay-c" },
    { from: "relay-c", to: "relay-ne" },
    { from: "relay-c", to: "relay-se" },
    { from: "relay-ne", to: "relay-e" },
    { from: "relay-se", to: "relay-e" },
    { from: "relay-ne", to: "relay-se" },
    { from: "relay-e", to: "core" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 8,
          interval: 0.55,
          delay: 0.2,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "north",
          count: 8,
          interval: 0.4,
          delay: 0.2,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "south",
          count: 8,
          interval: 0.4,
          delay: 0.3,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 12,
          interval: 0.32,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "north",
          count: 6,
          interval: 0.5,
          delay: 0.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "shielded",
          entryNodeId: "south",
          count: 5,
          interval: 0.85,
          delay: 0.3,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 3,
          interval: 1.3,
          delay: 0.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "shielded",
          entryNodeId: "north",
          count: 4,
          interval: 0.8,
          delay: 0.2,
        },
        {
          attackerTypeId: "shielded",
          entryNodeId: "south",
          count: 4,
          interval: 0.8,
          delay: 0.3,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 4,
          interval: 1.1,
          delay: 0.5,
        },
      ],
    },
  ],
  winCondition: "Clear five waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
