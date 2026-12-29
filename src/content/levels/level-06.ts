import type { LevelDef } from "../../core/types";

export const level06: LevelDef = {
  id: "level-06",
  index: 6,
  name: "Isolated Node",
  summary: "Threats arrive from opposite sides of the ledger.",
  objective: "Keep both approaches open so the ledger is never cut off from honest peers.",
  hint: "One Signature Check cannot watch both arms. Split your credits across the west and east approaches.",
  briefing: {
    attackName: "Eclipse attack",
    occurrence: "research",
    occurrenceNote:
      "Heilman, Kendler, Zohar, and Goldberg studied eclipse attacks on Bitcoin’s peer-to-peer network and presented the work at USENIX Security 2015. Their experiments used live Bitcoin nodes they operated. This is research on node isolation, not a report that the public Bitcoin network was eclipsed.",
    history:
      "An eclipse attack monopolizes a victim node’s connections so the node sees only the attacker’s view of the chain. The 2015 paper measured the IP resources needed against Bitcoin Core 0.9.3 and proposed countermeasures. Bitcoin Core 0.10.1 (27 April 2015) shipped several of those address-manager changes. Later releases added feeler connections (0.13.1), test-before-evict (0.17.0), and anchor connections that survive restart (0.21.0).",
    mitigation:
      "Keep the node on current Bitcoin Core, prefer a diverse set of outbound peers, and avoid depending on a single network path. Optech also recommends multiple network interfaces and, where possible, some connections over trusted paths. Isolation is a node-level failure: other honest nodes can still follow the valid chain.",
    sources: [
      {
        title: "Eclipse Attacks on Bitcoin’s Peer-to-Peer Network",
        url: "https://www.usenix.org/conference/usenixsecurity15/technical-sessions/presentation/heilman",
        publisher: "Heilman, Kendler, Zohar, and Goldberg, USENIX Security 2015",
      },
      {
        title: "Bitcoin Core version 0.10.1 released",
        url: "https://bitcoin.org/en/release/v0.10.1",
        publisher: "Bitcoin.org / Bitcoin Core",
      },
      {
        title: "Bitcoin Core version 0.13.1 released",
        url: "https://bitcoin.org/en/release/v0.13.1",
        publisher: "Bitcoin.org / Bitcoin Core",
      },
      {
        title: "Bitcoin Core 0.17.0",
        url: "https://bitcoincore.org/en/releases/0.17.0/",
        publisher: "Bitcoin Core",
      },
      {
        title: "Bitcoin Core 0.21.0",
        url: "https://bitcoincore.org/en/releases/0.21.0/",
        publisher: "Bitcoin Core",
      },
      {
        title: "Eclipse attacks",
        url: "https://bitcoinops.org/en/topics/eclipse-attacks/",
        publisher: "Bitcoin Optech",
      },
    ],
    diagram: "eclipse",
  },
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
  winCondition: "Clear three waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
