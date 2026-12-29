import type { LevelDef } from "../../core/types";

export const level06: LevelDef = {
  id: "level-06",
  index: 6,
  name: "Split Attention",
  summary: "Attackers arrive from opposite sides.",
  objective: "Defend approaches from opposite sides.",
  hint: "One turret cannot watch both arms. Split your credits across the west and east approaches.",
  difficulty: "medium",
  startingCredits: 230,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 70, y: 270 }, placeable: false },
    { id: "east", kind: "entry", position: { x: 890, y: 270 }, placeable: false },
    { id: "west-relay", kind: "relay", position: { x: 250, y: 270 }, placeable: true },
    { id: "east-relay", kind: "relay", position: { x: 710, y: 270 }, placeable: true },
    { id: "north", kind: "relay", position: { x: 480, y: 120 }, placeable: true },
    { id: "south", kind: "relay", position: { x: 480, y: 420 }, placeable: true },
    { id: "core", kind: "core", position: { x: 480, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "west-relay" },
    { from: "west-relay", to: "core" },
    { from: "east", to: "east-relay" },
    { from: "east-relay", to: "core" },
    { from: "core", to: "north" },
    { from: "core", to: "south" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.65,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "east",
          count: 6,
          interval: 0.65,
          delay: 0.2,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 7,
          interval: 0.5,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "east",
          count: 3,
          interval: 1.3,
          delay: 0.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 3,
          interval: 1.2,
          delay: 0.3,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "east",
          count: 8,
          interval: 0.45,
          delay: 0.2,
        },
      ],
    },
  ],
  winCondition: "Clear three waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
