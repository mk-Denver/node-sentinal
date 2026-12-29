import type { LevelDef } from "../../core/types";

export const level03: LevelDef = {
  id: "level-03",
  index: 3,
  name: "Hidden Block",
  summary: "Fast race transactions on a longer bent path.",
  objective: "Stop Race Tx units on a longer path before they reach the ledger.",
  hint: "Race Tx units outrun a lone Signature Check. Put a Confirm Delay on the first bend so later shots can land.",
  briefing: {
    attackName: "Finney attack",
    occurrence: "described-risk",
    occurrenceNote:
      "Hal Finney described this variant on Bitcointalk on 13 February 2011. It is a documented risk for unconfirmed acceptance. This briefing does not treat it as a confirmed large-scale incident on Bitcoin.",
    history:
      "In the Bitcointalk thread “Best practice for fast transaction acceptance,” Finney described a miner who finds a block, withholds it, pays a merchant with the same coins, and later releases the withheld block so the merchant’s unconfirmed payment is displaced. The scenario assumes the merchant released goods before confirmation. It is a design discussion from 2011, not a published measurement of widespread Finney fraud on the live network.",
    mitigation:
      "Requiring at least one confirmation before releasing goods closes the unconfirmed window Finney described. Waiting longer raises the cost of any later reorganization. Fast checkout policies remain a merchant risk choice, not a change to Bitcoin consensus.",
    sources: [
      {
        title: "Best practice for fast transaction acceptance — Hal Finney’s 13 February 2011 comment",
        url: "https://bitcointalk.org/index.php?topic=3441.msg48384",
        publisher: "Bitcointalk",
      },
      {
        title: "Bitcoin: A Peer-to-Peer Electronic Cash System",
        url: "https://bitcoin.org/bitcoin.pdf",
        publisher: "Satoshi Nakamoto, 2008",
      },
      {
        title: "Block Chain — Bitcoin Developer Guide",
        url: "https://developer.bitcoin.org/devguide/block_chain.html",
        publisher: "Bitcoin.org developer documentation",
      },
    ],
    diagram: "finney",
  },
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
  winCondition: "Clear both waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
