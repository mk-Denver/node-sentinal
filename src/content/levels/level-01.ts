import type { LevelDef } from "../../core/types";

export const level01: LevelDef = {
  id: "level-01",
  index: 1,
  name: "Double-Spend Watch",
  summary: "A single peer lane and one wave of probe transactions.",
  objective: "Place a Signature Check and stop unconfirmed spends from reaching the ledger.",
  hint: "Place a Signature Check on the middle relay before you start the wave. It can cover the path to the ledger.",
  briefing: {
    attackName: "Double spending",
    occurrence: "foundational",
    occurrenceNote:
      "Double spending is the problem Bitcoin was designed to solve. Confirmed history on Bitcoin is protected by proof of work; the remaining risk is mainly for payments treated as final before confirmation.",
    history:
      "The 2008 Bitcoin white paper states that digital signatures alone cannot stop a payer from spending the same coin twice, and that a mint is the usual trusted fix. Bitcoin replaces that mint with a peer-to-peer timestamp server: nodes accept the chain with the most proof of work, and a later conflicting spend of the same output is rejected. The developer guide still describes each output as spendable only once; any later reference is a forbidden double spend.",
    mitigation:
      "Full nodes independently validate that inputs are unspent. Recipients wait for confirmations so a conflicting spend would have to redo proof of work. Zero-confirmation acceptance is a separate, weaker policy and is covered in later briefings.",
    sources: [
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
      {
        title: "Transactions — Bitcoin Developer Guide",
        url: "https://developer.bitcoin.org/devguide/transactions.html",
        publisher: "Bitcoin.org developer documentation",
      },
    ],
    diagram: "double-spend",
  },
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
  winCondition: "Clear the wave with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
