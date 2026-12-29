import type { LevelDef } from "../../core/types";

export const level10: LevelDef = {
  id: "level-10",
  index: 10,
  name: "Invalid Ledger",
  summary: "Every threat type across a full mesh aimed at consensus.",
  objective: "Survive the mixed finale and keep invalid history off the ledger.",
  hint: "Save some credits for the last two waves. The Masked Miners and Heavy Blocks arrive after the swarm.",
  briefing: {
    attackName: "Inflation and invalid-block bugs",
    occurrence: "observed-on-bitcoin",
    occurrenceNote:
      "On 15 August 2010, block 74638 contained a transaction that created a huge overflowed output (CVE-2010-5139). That incident happened on Bitcoin and was patched. A later bug, CVE-2018-17144, was a patched Bitcoin Core vulnerability; the 20 September 2018 disclosure said developers were unaware of any attempt to exploit it.",
    history:
      "Bitcointalk’s 15 August 2010 thread “Strange block 74638” recorded a block whose transaction outputs overflowed the value check, creating far more bitcoin than the inputs allowed. CVE-2010-5139 describes an integer overflow in wxBitcoin and bitcoind before 0.3.11 that let a crafted transaction bypass intended economic limits. The network abandoned the invalid chain after a patched client rejected the overflow. In 2018, Bitcoin Core disclosed CVE-2018-17144: a missed duplicate-input check that could crash nodes and, in some versions, allow inflation. Fixes shipped in 0.16.3 and related releases. Core’s disclosure said more than half of hashrate had upgraded and that no exploitation was known at that time.",
    mitigation:
      "Full nodes must enforce consensus, including value and duplicate-input checks, and operators should upgrade when a consensus bug is patched. An invalid block is not made valid by hashrate; honest nodes reject it. After the 2010 fix, the overflow coins did not remain on the chain accepted by upgraded nodes.",
    sources: [
      {
        title: "Strange block 74638",
        url: "https://bitcointalk.org/index.php?topic=822.0",
        publisher: "Bitcointalk, 15 August 2010",
      },
      {
        title: "CVE-2010-5139",
        url: "https://www.cve.org/CVERecord?id=CVE-2010-5139",
        publisher: "CVE / MITRE",
      },
      {
        title: "Disclosure of CVE-2018-17144",
        url: "https://bitcoincore.org/en/2018/09/20/notice/",
        publisher: "Bitcoin Core, 20 September 2018",
      },
      {
        title: "Bitcoin Core 0.16.3 Released",
        url: "https://bitcoincore.org/en/2018/09/18/release-0.16.3/",
        publisher: "Bitcoin Core, 18 September 2018",
      },
      {
        title: "Security Advisories",
        url: "https://bitcoincore.org/en/security-advisories/",
        publisher: "Bitcoin Core",
      },
    ],
    diagram: "inflation",
  },
  difficulty: "finale",
  startingCredits: 280,
  coreHp: 12,
  allowedDefenseIds: ["pulse", "beacon", "cannon", "burst"],
  nodes: [
    { id: "west", kind: "entry", position: { x: 70, y: 270 }, placeable: false },
    { id: "north", kind: "entry", position: { x: 400, y: 70 }, placeable: false },
    { id: "south", kind: "entry", position: { x: 400, y: 470 }, placeable: false },
    { id: "relay-w", kind: "relay", position: { x: 240, y: 270 }, placeable: true },
    { id: "relay-c", kind: "relay", position: { x: 400, y: 270 }, placeable: true },
    { id: "relay-ne", kind: "relay", position: { x: 560, y: 180 }, placeable: true },
    { id: "relay-se", kind: "relay", position: { x: 560, y: 360 }, placeable: true },
    { id: "relay-e", kind: "relay", position: { x: 720, y: 270 }, placeable: true },
    { id: "core", kind: "core", position: { x: 880, y: 270 }, placeable: false },
  ],
  edges: [
    { from: "west", to: "relay-w" },
    { from: "relay-w", to: "relay-c" },
    { from: "north", to: "relay-c" },
    { from: "south", to: "relay-c" },
    { from: "relay-c", to: "relay-ne" },
    { from: "relay-c", to: "relay-se" },
    { from: "relay-ne", to: "relay-e" },
    { from: "relay-se", to: "relay-e" },
    { from: "relay-ne", to: "relay-se" },
    { from: "relay-e", to: "core" },
  ],
  waves: [
    {
      spawns: [
        {
          attackerTypeId: "scout",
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
          entryNodeId: "north",
          count: 8,
          interval: 0.4,
          delay: 0.2,
        },
        {
          attackerTypeId: "sprinter",
          entryNodeId: "south",
          count: 8,
          interval: 0.4,
          delay: 0.3,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "sprinter",
          entryNodeId: "west",
          count: 12,
          interval: 0.32,
          delay: 0.2,
        },
        {
          attackerTypeId: "scout",
          entryNodeId: "north",
          count: 6,
          interval: 0.5,
          delay: 0.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "shielded",
          entryNodeId: "south",
          count: 5,
          interval: 0.85,
          delay: 0.3,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 3,
          interval: 1.3,
          delay: 0.4,
        },
      ],
    },
    {
      spawns: [
        {
          attackerTypeId: "shielded",
          entryNodeId: "north",
          count: 4,
          interval: 0.8,
          delay: 0.2,
        },
        {
          attackerTypeId: "shielded",
          entryNodeId: "south",
          count: 4,
          interval: 0.8,
          delay: 0.3,
        },
        {
          attackerTypeId: "brute",
          entryNodeId: "west",
          count: 4,
          interval: 1.1,
          delay: 0.5,
        },
      ],
    },
  ],
  winCondition: "Clear five waves with ledger integrity above 0.",
  lossCondition: "Ledger integrity reaches 0.",
};
