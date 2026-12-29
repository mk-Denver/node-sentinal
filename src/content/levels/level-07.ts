import type { LevelDef } from "../../core/types";

export const level07: LevelDef = {
  id: "level-07",
  index: 7,
  name: "Withheld Work",
  summary: "Three miner paths share one choke, and credits are tight.",
  objective: "Win with too few credits to cover every node.",
  hint: "You cannot buy a defense for every node. Spend on the choke where the three paths meet.",
  briefing: {
    attackName: "Selfish mining",
    occurrence: "theoretical",
    occurrenceNote:
      "Selfish mining is a published incentive analysis, named in Eyal and Sirer’s 2013 paper. Bitcoin Optech notes the idea was discussed earlier and that there is no known practical protocol fix beyond keeping any cartel from reaching a large hashrate share. This briefing does not claim a confirmed intentional selfish-mining campaign that captured Bitcoin.",
    history:
      "“Majority is not Enough: Bitcoin Mining is Vulnerable” (arXiv, November 2013) argued that a colluding minority can withhold newly found blocks and later publish them to orphan honest work, earning more than its fair share under the paper’s model. Optech summarizes the later teaching form: around one-third of hashrate is the often-cited threshold in the fewest-assumption analysis, and a lasting majority can censor. Optech also notes possible accidental effects in 2015 when mining was concentrated and block relay across some paths was slow.",
    mitigation:
      "The practical defense is decentralized hashrate and fast, reliable block relay so honest miners see new tips quickly. Compact block relay and related propagation work were motivated in part by these latency and incentive problems. Node operators cannot “patch away” selfish mining; they can refuse invalid blocks and follow the most-work valid chain.",
    sources: [
      {
        title: "Majority is not Enough: Bitcoin Mining is Vulnerable",
        url: "https://arxiv.org/abs/1311.0243",
        publisher: "Ittay Eyal and Emin Gün Sirer, 2013",
      },
      {
        title: "Selfish mining",
        url: "https://bitcoinops.org/en/topics/selfish-mining/",
        publisher: "Bitcoin Optech",
      },
      {
        title: "Bitcoin: A Peer-to-Peer Electronic Cash System",
        url: "https://bitcoin.org/bitcoin.pdf",
        publisher: "Satoshi Nakamoto, 2008",
      },
    ],
    diagram: "selfish-mining",
  },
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
  winCondition: "Clear three waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
