import type { LevelDef } from "../../core/types";

export const level04: LevelDef = {
  id: "level-04",
  index: 4,
  name: "Mutable TXID",
  summary: "Heavy blocks mixed into a straight relay lane.",
  objective: "Stop Heavy Blocks before they reach the ledger.",
  hint: "Heavy Blocks soak Signature Check fire. Keep a Hash Watch on the node nearest the ledger.",
  briefing: {
    attackName: "Transaction malleability",
    occurrence: "observed-on-bitcoin",
    occurrenceNote:
      "In February 2014, Bitcoin.org reported that many identical transactions with different IDs were being relayed, and that some exchanges and wallets mishandled them. Malleability changes identifiers; it does not by itself change who is paid.",
    history:
      "Before Segregated Witness, a transaction ID hashed signature data, so a third party could sometimes change the ID without changing the payment. On 11 February 2014 Bitcoin.org issued an alert: duplicate transactions with new IDs were circulating, some services had accounting trouble, emergency protocol changes were not required, and users’ coins were not at risk if they waited for confirmation. BIP 62 proposed piecemeal malleability rules and was later closed. BIP 66 later required strict DER signatures. BIP 141 moved signatures into a witness that is not part of the txid.",
    mitigation:
      "Wallets should not treat a missing original txid as proof that a payment failed. SegWit transactions that spend only SegWit outputs are not third-party txid-malleable. Confirmations still matter: services should credit deposits from confirmed transactions and from the actual outputs, not from a single remembered identifier.",
    sources: [
      {
        title: "Transaction malleability alert, 11 February 2014",
        url: "https://bitcoin.org/en/alert/2014-02-11-malleability",
        publisher: "Bitcoin.org",
      },
      {
        title: "BIP 62: Dealing with malleability",
        url: "https://bitcoin.org/bip/62/",
        publisher: "Bitcoin BIPs",
      },
      {
        title: "BIP 141: Segregated Witness (Consensus layer)",
        url: "https://bitcoin.org/bip/141/",
        publisher: "Bitcoin BIPs",
      },
      {
        title: "BIP 66: Strict DER signatures",
        url: "https://bitcoin.org/bip/66/",
        publisher: "Bitcoin BIPs",
      },
      {
        title: "Segregated Witness Benefits",
        url: "https://bitcoincore.org/en/2016/01/26/segwit-benefits/",
        publisher: "Bitcoin Core",
      },
    ],
    diagram: "malleability",
  },
  difficulty: "medium",
  startingCredits: 200,
  coreHp: 10,
  allowedDefenseIds: ["pulse", "cannon"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 80, y: 270 }, placeable: false },
    { id: "post-a", kind: "relay", position: { x: 280, y: 270 }, placeable: true },
    { id: "post-b", kind: "relay", position: { x: 480, y: 270 }, placeable: true },
    { id: "post-c", kind: "relay", position: { x: 680, y: 270 }, placeable: true },
    { id: "side-n", kind: "relay", position: { x: 480, y: 140 }, placeable: true },
    { id: "side-s", kind: "relay", position: { x: 480, y: 400 }, placeable: true },
    { id: "core", kind: "core", position: { x: 860, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "post-a" },
    { from: "post-a", to: "post-b" },
    { from: "post-b", to: "post-c" },
    { from: "post-c", to: "core" },
    { from: "post-b", to: "side-n" },
    { from: "post-b", to: "side-s" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.7,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 2,
          interval: 1.6,
          delay: 1.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 4,
          interval: 1.4,
          delay: 0.3,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.6,
          delay: 0.8,
        },
      ],
    },
  ],
  winCondition: "Clear both waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
