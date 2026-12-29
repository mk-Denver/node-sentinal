import type { LevelDef } from "../../core/types";

export const level03: LevelDef = {
  id: "level-03",
  index: 3,
  name: "Fast Lane",
  summary: "Sprinters on a longer bent path.",
  objective: "Stop Sprinters on a longer path.",
  hint: "Sprinters outrun a lone turret. Put a Slow Beacon on the first bend so later shots can land.",
  difficulty: "easy",
  startingCredits: 170,
  coreHp: 10,
  allowedDefenseIds: ["pulse", "beacon"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 70, y: 400 }, placeable: false },
    { id: "bend-1", kind: "relay", position: { x: 220, y: 400 }, placeable: true },
    { id: "bend-2", kind: "relay", position: { x: 220, y: 160 }, placeable: true },
    { id: "bend-3", kind: "relay", position: { x: 520, y: 160 }, placeable: true },
    { id: "bend-4", kind: "relay", position: { x: 520, y: 380 }, placeable: true },
    { id: "core", kind: "core", position: { x: 860, y: 380 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "bend-1" },
    { from: "bend-1", to: "bend-2" },
    { from: "bend-2", to: "bend-3" },
    { from: "bend-3", to: "bend-4" },
    { from: "bend-4", to: "core" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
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
          entryNodeId: "west",
          count: 10,
          interval: 0.45,
          delay: 0.2,
        },
      ],
    },
  ],
  winCondition: "Clear both waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
