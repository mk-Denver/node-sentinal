import type { LevelDef } from "../../core/types";

export const level02: LevelDef = {
  id: "level-02",
  index: 2,
  name: "Race Broadcast",
  summary: "Two peer gates merge before the ledger.",
  objective: "Defend two entries that merge before the ledger core.",
  hint: "Both gates feed the same junction. A Signature Check there can cover the two lanes at once.",
  briefing: {
    attackName: "Race attack",
    occurrence: "research",
    occurrenceNote:
      "Race attacks target merchants who treat an unconfirmed payment as final. Karame, Androulaki, and Capkun studied this against Bitcoin fast payments in 2012. This is a researched risk for zero-confirmation acceptance, not a rewrite of confirmed Bitcoin history.",
    history:
      "When a payment is accepted as soon as it is seen, a conflicting spend of the same coins can be racing across the network at the same time. The 2012 paper “Two Bitcoins at the Price of One?” (ACM CCS title: “Double-spending fast payments in bitcoin”) analyzed that window and found that fast payments without confirmation were a weak setting. The work is a laboratory and measurement study of the deployed protocol, not a report that Bitcoin’s confirmed ledger was reversed.",
    mitigation:
      "The reliable defense is to wait for one or more confirmations before treating a payment as settled. Research and operator guidance also discuss watching for conflicting spends and avoiding a node view that can be isolated, but those steps do not replace confirmations.",
    sources: [
      {
        title: "Two Bitcoins at the Price of One? Double-Spending Attacks on Fast Payments in Bitcoin",
        url: "https://eprint.iacr.org/2012/248",
        publisher: "Karame, Androulaki, and Capkun, IACR ePrint 2012/248",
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
    diagram: "race",
  },
  difficulty: "easy",
  startingCredits: 160,
  coreHp: 10,
  allowedDefenseIds: ["pulse"],
  nodes: [
    { id: "north-gate", kind: "entry", position: { x: 90, y: 120 }, placeable: false },
    { id: "south-gate", kind: "entry", position: { x: 90, y: 420 }, placeable: false },
    { id: "junction", kind: "relay", position: { x: 400, y: 270 }, placeable: true },
    { id: "ridge", kind: "relay", position: { x: 400, y: 140 }, placeable: true },
    { id: "core", kind: "core", position: { x: 840, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "north-gate", to: "junction" },
    { from: "south-gate", to: "junction" },
    { from: "junction", to: "ridge" },
    { from: "junction", to: "core" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "north-gate",
          count: 4,
          interval: 0.8,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "south-gate",
          count: 4,
          interval: 0.8,
          delay: 0.5,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "north-gate",
          count: 5,
          interval: 0.7,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "south-gate",
          count: 5,
          interval: 0.7,
          delay: 0.2,
        },
      ],
    },
  ],
  winCondition: "Clear both waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
