import type { LevelDef } from "../../core/types";

export const level07: LevelDef = {
  id: "level-07",
  index: 7,
  name: "Thin Budget",
  summary: "Three paths share one choke, and credits are tight.",
  objective: "Win with too few credits to cover every node.",
  hint: "You cannot buy a turret for every node. Spend on the choke where the three paths meet.",
  difficulty: "hard",
  startingCredits: 180,
  coreHp: 10,
  allowedDefenseIds: ["pulse", "beacon", "cannon"],
  nodes: [
    { id: "entry-n", kind: "entry", position: { x: 80, y: 100 }, placeable: false },
    { id: "entry-m", kind: "entry", position: { x: 80, y: 270 }, placeable: false },
    { id: "entry-s", kind: "entry", position: { x: 80, y: 440 }, placeable: false },
    { id: "lane-n", kind: "relay", position: { x: 280, y: 100 }, placeable: true },
    { id: "lane-m", kind: "relay", position: { x: 280, y: 270 }, placeable: true },
    { id: "lane-s", kind: "relay", position: { x: 280, y: 440 }, placeable: true },
    { id: "choke", kind: "relay", position: { x: 520, y: 270 }, placeable: true },
    { id: "core", kind: "core", position: { x: 840, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "entry-n", to: "lane-n" },
    { from: "lane-n", to: "choke" },
    { from: "entry-m", to: "lane-m" },
    { from: "lane-m", to: "choke" },
    { from: "entry-s", to: "lane-s" },
    { from: "lane-s", to: "choke" },
    { from: "choke", to: "core" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "entry-n",
          count: 5,
          interval: 0.6,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "entry-s",
          count: 5,
          interval: 0.6,
          delay: 0.3,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "entry-m",
          count: 8,
          interval: 0.45,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "entry-n",
          count: 4,
          interval: 0.6,
          delay: 0.5,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "brute",
          entryNodeId: "entry-m",
          count: 3,
          interval: 1.3,
          delay: 0.3,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "entry-n",
          count: 5,
          interval: 0.5,
          delay: 0.2,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "entry-s",
          count: 5,
          interval: 0.5,
          delay: 0.4,
        },
      ],
    },
  ],
  winCondition: "Clear three waves with core HP above 0.",
  lossCondition: "Core HP reaches 0.",
};
