import type { LevelDef } from "../../core/types";

export const level05: LevelDef = {
  id: "level-05",
  index: 5,
  name: "Crosslink",
  summary: "Three entries feed a shared mesh.",
  objective: "Hold a mesh with three entries.",
  hint: "Each wave favors a different entry. Cover the lane that lights up first, then spend leftover credits on the others.",
  difficulty: "medium",
  startingCredits: 220,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 80, y: 270 }, placeable: false },
    { id: "north", kind: "entry", position: { x: 480, y: 80 }, placeable: false },
    { id: "south", kind: "entry", position: { x: 480, y: 460 }, placeable: false },
    { id: "relay-w", kind: "relay", position: { x: 280, y: 270 }, placeable: true },
    { id: "relay-c", kind: "relay", position: { x: 480, y: 270 }, placeable: true },
    { id: "relay-e", kind: "relay", position: { x: 680, y: 270 }, placeable: true },
    { id: "core", kind: "core", position: { x: 860, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "relay-w" },
    { from: "relay-w", to: "relay-c" },
    { from: "relay-c", to: "relay-e" },
    { from: "relay-e", to: "core" },
    { from: "north", to: "relay-c" },
    { from: "south", to: "relay-c" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 8,
          interval: 0.6,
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
          interval: 0.5,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "south",
          count: 6,
          interval: 0.65,
          delay: 0.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.55,
          delay: 0.2,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "north",
          count: 6,
          interval: 0.45,
          delay: 0.3,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "south",
          count: 6,
          interval: 0.45,
          delay: 0.5,
        },
      ],
    },
  ],
  winCondition: "Clear three waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
