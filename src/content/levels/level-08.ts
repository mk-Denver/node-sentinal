import type { LevelDef } from "../../core/types";

export const level08: LevelDef = {
  id: "level-08",
  index: 8,
  name: "Majority Hash",
  summary: "Masked miners take reduced damage on a long lane.",
  objective: "Handle Masked Miners that take reduced damage.",
  hint: "Masked Miners take reduced damage. Slow them first, then focus Hash Watch fire.",
  briefing: {
    attackName: "51% attack",
    occurrence: "concentration-risk",
    occurrenceNote:
      "A successful majority-hashrate rewrite of Bitcoin’s chain has not been observed. In June 2014 the GHash.io pool publicly addressed community concern as its share approached the 51% scenario and stated it would not carry out such an attack. The white paper’s security argument still assumes honest nodes control more CPU power than any cooperating attacker.",
    history:
      "Nakamoto’s white paper says the system is secure while honest nodes collectively control more CPU power than any cooperating group of attackers, because rewriting history requires redoing proof of work. The developer guide likewise notes that only a majority of hashing power could reliably revise transaction history, while even less than half can still have a chance against a small number of confirmations. In 2014, GHash.io’s growth made pool concentration a public operational concern. The pool’s 16 June 2014 statement said it would never participate in a 51% attack or double spend against Bitcoin. That episode was a concentration scare, not a successful rewrite of Bitcoin.",
    mitigation:
      "More confirmations raise the work needed to replace a payment, though a lasting majority could still outpace the honest chain. The durable defenses are widely distributed hashrate, independent full-node validation, and the economic cost of attacking a system the attacker would also devalue. Users with large payments wait for more confirmations.",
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
        title: "GHash.IO is open for discussion (16 June 2014)",
        url: "https://pressat.co.uk/releases/ghashio-is-open-for-discussion-93ee9eeb66b80e94bbe31705d451780e/",
        publisher: "GHash.IO press statement",
      },
    ],
    diagram: "majority",
  },
  difficulty: "hard",
  startingCredits: 240,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 70, y: 270 }, placeable: false },
    { id: "post-1", kind: "relay", position: { x: 250, y: 270 }, placeable: true },
    { id: "post-2", kind: "relay", position: { x: 450, y: 270 }, placeable: true },
    { id: "post-3", kind: "relay", position: { x: 650, y: 270 }, placeable: true },
    { id: "high-n", kind: "relay", position: { x: 450, y: 120 }, placeable: true },
    { id: "high-s", kind: "relay", position: { x: 450, y: 420 }, placeable: true },
    { id: "core", kind: "core", position: { x: 860, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "post-1" },
    { from: "post-1", to: "post-2" },
    { from: "post-2", to: "post-3" },
    { from: "post-3", to: "core" },
    { from: "post-2", to: "high-n" },
    { from: "post-2", to: "high-s" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.6,
          delay: 0.2,
        },
        {
          attackerTypeId: "shielded",
          entryNodeId: "west",
          count: 3,
          interval: 1.1,
          delay: 1,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "shielded",
          entryNodeId: "west",
          count: 5,
          interval: 0.9,
          delay: 0.3,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.55,
          delay: 0.6,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "shielded",
          entryNodeId: "west",
          count: 6,
          interval: 0.8,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 2,
          interval: 1.5,
          delay: 1.2,
        },
      ],
    },
  ],
  winCondition: "Clear three waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
