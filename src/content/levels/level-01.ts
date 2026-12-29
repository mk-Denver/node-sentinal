import type { LevelDef } from "../../core/types";

export const level01: LevelDef = {
  id: "level-01",
  index: 1,
  name: "First Watch",
  summary: "A single lane and one wave of Scouts.",
  objective: "Learn to place one turret and survive a single lane.",
  hint: "Place a Pulse Turret on the middle relay before you start the wave. It can cover the path to the core.",
  difficulty: "tutorial",
  startingCredits: 120,
  coreHp: 6,
  allowedDefenseIds: ["pulse"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 80, y: 270 }, placeable: false },
    { id: "mid", kind: "relay", position: { x: 360, y: 270 }, placeable: true },
    { id: "north", kind: "relay", position: { x: 360, y: 190 }, placeable: true },
    { id: "core", kind: "core", position: { x: 820, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "mid" },
    { from: "mid", to: "north" },
    { from: "mid", to: "core" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 8,
          interval: 0.85,
          delay: 0.2,
        },
      ],
    },
  ],
  winCondition: "Clear the wave with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
