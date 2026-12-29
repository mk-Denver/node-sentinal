import type { LevelDef } from "../../core/types";

export const level05: LevelDef = {
  id: "level-05",
  index: 5,
  name: "False Crowd",
  summary: "Three peer entries feed a shared mesh.",
  objective: "Hold a mesh with three entries against a crowd of fake peers.",
  hint: "Each wave favors a different entry. Cover the lane that lights up first, then spend leftover credits on the others.",
  briefing: {
    attackName: "Sybil attack",
    occurrence: "foundational",
    occurrenceNote:
      "The Sybil attack is a general peer-to-peer threat named by John Douceur in 2002. Bitcoin’s consensus does not count IP addresses as votes. Fake identities still matter for a node’s peer table, which is why later eclipse defenses exist.",
    history:
      "Douceur’s IPTPS 2002 paper showed that a peer-to-peer system without a trusted identity authority can be flooded with forged identities, undermining redundancy. Bitcoin’s white paper answers the consensus form of that problem with proof of work: one CPU, one vote, rather than one IP address, one vote. The network remains open, so anyone can still run many nodes. That openness is useful, and it is also why a single operator can appear as many peers.",
    mitigation:
      "Consensus follows accumulated proof of work, not a majority of socket connections. Node operators still need diverse peers so one party cannot dominate their local view. Bitcoin Core’s later address-manager and eclipse countermeasures are aimed at that peer-layer risk.",
    sources: [
      {
        title: "The Sybil Attack",
        url: "https://www.microsoft.com/en-us/research/publication/the-sybil-attack/",
        publisher: "John R. Douceur, Microsoft Research, IPTPS 2002",
      },
      {
        title: "Bitcoin: A Peer-to-Peer Electronic Cash System",
        url: "https://bitcoin.org/bitcoin.pdf",
        publisher: "Satoshi Nakamoto, 2008",
      },
      {
        title: "Eclipse attacks",
        url: "https://bitcoinops.org/en/topics/eclipse-attacks/",
        publisher: "Bitcoin Optech",
      },
    ],
    diagram: "sybil",
  },
  difficulty: "medium",
  startingCredits: 220,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 80, y: 270 }, placeable: false },
    { id: "north", kind: "entry", position: { x: 480, y: 80 }, placeable: false },
    { id: "south", kind: "entry", position: { x: 480, y: 460 }, placeable: false },
    { id: "relay-w", kind: "relay", position: { x: 280, y: 270 }, placeable: true },
    { id: "relay-c", kind: "relay", position: { x: 480, y: 270 }, placeable: true },
    { id: "relay-e", kind: "relay", position: { x: 680, y: 270 }, placeable: true },
    { id: "core", kind: "core", position: { x: 860, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "relay-w" },
    { from: "relay-w", to: "relay-c" },
    { from: "relay-c", to: "relay-e" },
    { from: "relay-e", to: "core" },
    { from: "north", to: "relay-c" },
    { from: "south", to: "relay-c" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 8,
          interval: 0.6,
          delay: 0.2,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "north",
          count: 8,
          interval: 0.5,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "south",
          count: 6,
          interval: 0.65,
          delay: 0.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "scout",
          entryNodeId: "west",
          count: 6,
          interval: 0.55,
          delay: 0.2,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "north",
          count: 6,
          interval: 0.45,
          delay: 0.3,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "south",
          count: 6,
          interval: 0.45,
          delay: 0.5,
        },
      ],
    },
  ],
  winCondition: "Clear three waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
