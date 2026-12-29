import type { LevelDef } from "../../core/types";

export const level09: LevelDef = {
  id: "level-09",
  index: 9,
  name: "Hijacked Path",
  summary: "Dense Race Tx packs on a wide relay corridor.",
  objective: "Break up dense transaction packs before delayed blocks isolate the ledger.",
  hint: "Swarms bunch up on the long middle edge. A Mempool Sweep there can hit several attackers at once.",
  briefing: {
    attackName: "BGP routing attack",
    occurrence: "research",
    occurrenceNote:
      "Apostolaki, Zohar, and Vanbever studied routing attacks on Bitcoin and published “Hijacking Bitcoin” at IEEE S&P 2017. The work combines measurements, topology analysis, and experiments against deployed software. It is research on Internet routing risk, not a report that a routing attack rewrote Bitcoin consensus.",
    history:
      "Bitcoin nodes talk over the public Internet, so whoever controls routing can delay or isolate traffic. The 2017 paper presented partition and delay scenarios and reported that Bitcoin hosting and traffic were concentrated in a small number of networks. The authors’ project page also reported that some Bitcoin nodes’ traffic was diverted by BGP hijacks during their measurement window. Those observations concern reachability and delay. They do not show a successful double-spend of confirmed Bitcoin payments by routing alone.",
    mitigation:
      "Operators can reduce exposure with diverse connectivity, monitoring for sudden path changes, and software that does not treat a delayed or isolated view as final. The same authors later proposed SABRE, a relay network design intended to keep block delivery available even if some Internet paths are hijacked. Full nodes still reject invalid blocks once honest data arrives.",
    sources: [
      {
        title: "Hijacking Bitcoin: Routing Attacks on Cryptocurrencies",
        url: "https://arxiv.org/abs/1605.07524",
        publisher: "Apostolaki, Zohar, and Vanbever, arXiv / IEEE S&P 2017",
      },
      {
        title: "Hijacking Bitcoin paper PDF",
        url: "https://www.ieee-security.org/TC/SP2017/papers/137.pdf",
        publisher: "IEEE Symposium on Security and Privacy 2017",
      },
      {
        title: "Blockchain meets Internet Routing",
        url: "https://btc-hijack.ethz.ch/",
        publisher: "ETH Zürich project page",
      },
    ],
    diagram: "routing",
  },
  difficulty: "hard",
  startingCredits: 260,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon", "burst"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 70, y: 270 }, placeable: false },
    { id: "left", kind: "relay", position: { x: 240, y: 270 }, placeable: true },
    { id: "mid", kind: "relay", position: { x: 480, y: 270 }, placeable: true },
    { id: "right", kind: "relay", position: { x: 720, y: 270 }, placeable: true },
    { id: "up", kind: "relay", position: { x: 480, y: 140 }, placeable: true },
    { id: "down", kind: "relay", position: { x: 480, y: 400 }, placeable: true },
    { id: "core", kind: "core", position: { x: 880, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "left" },
    { from: "left", to: "mid" },
    { from: "mid", to: "right" },
    { from: "right", to: "core" },
    { from: "mid", to: "up" },
    { from: "mid", to: "down" },
    { from: "left", to: "up" },
    { from: "right", to: "down" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 12,
          interval: 0.35,
          delay: 0.2,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 14,
          interval: 0.3,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 2,
          interval: 1.4,
          delay: 1.5,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 16,
          interval: 0.28,
          delay: 0.2,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 12,
          interval: 0.3,
          delay: 0.2,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 3,
          interval: 1.2,
          delay: 0.8,
        },
      ],
    },
  ],
  winCondition: "Clear four waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
