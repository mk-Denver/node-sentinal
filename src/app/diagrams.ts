import type { BriefingDiagramId } from "../core/types";

const FRAME = `viewBox="0 0 420 220" role="img"`;

function svg(title: string, body: string): string {
  return `<svg ${FRAME} aria-label="${title}" class="briefing-diagram">${body}</svg>`;
}

function node(x: number, y: number, label: string, fill: string): string {
  return `<g>
    <rect x="${x - 28}" y="${y - 18}" width="56" height="36" rx="8" fill="${fill}" stroke="#f4d7a1" stroke-width="1.5"/>
    <text x="${x}" y="${y + 4}" text-anchor="middle" fill="#1a1208" font-size="10" font-family="Segoe UI, sans-serif">${label}</text>
  </g>`;
}

function arrow(x1: number, y1: number, x2: number, y2: number, color: string): string {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.5" marker-end="url(#arrow)"/>`;
}

const DEFS = `<defs>
  <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M 0 0 L 10 5 L 0 10 z" fill="#f0b45a"/>
  </marker>
</defs>`;

const DIAGRAMS: Record<BriefingDiagramId, string> = {
  "double-spend": svg(
    "One coin, two spends; the ledger keeps the first confirmed spend",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(70, 110, "Coin", "#f0b45a")}
    ${arrow(100, 96, 168, 62, "#e07a7a")}
    ${arrow(100, 124, 168, 158, "#7dcea0")}
    ${node(210, 58, "Spend A", "#e07a7a")}
    ${node(210, 162, "Spend B", "#7dcea0")}
    ${arrow(240, 162, 318, 118, "#7dcea0")}
    ${node(350, 110, "Ledger", "#8fd4a8")}
    <text x="210" y="112" text-anchor="middle" fill="#f4d7a1" font-size="11">First confirmed spend wins</text>`,
  ),
  race: svg(
    "Two conflicting payments race; confirmation settles the winner",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(70, 110, "Payer", "#f0b45a")}
    ${arrow(100, 96, 168, 62, "#e0c07a")}
    ${arrow(100, 124, 168, 158, "#e07a7a")}
    ${node(210, 58, "Merchant", "#8fb4d4")}
    ${node(210, 162, "Network", "#8fb4d4")}
    ${arrow(240, 110, 318, 110, "#7dcea0")}
    ${node(350, 110, "Block", "#8fd4a8")}
    <text x="210" y="200" text-anchor="middle" fill="#f4d7a1" font-size="11">Wait for a block before release</text>`,
  ),
  finney: svg(
    "A withheld block can displace an unconfirmed payment",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(80, 70, "Miner", "#c9a36a")}
    ${node(80, 160, "Hidden", "#e07a7a")}
    ${arrow(110, 70, 188, 110, "#e0c07a")}
    ${node(230, 110, "Shop", "#8fb4d4")}
    ${arrow(260, 110, 328, 110, "#7dcea0")}
    ${node(360, 110, "Confirm", "#8fd4a8")}
    <text x="210" y="200" text-anchor="middle" fill="#f4d7a1" font-size="11">Do not treat 0-conf as final</text>`,
  ),
  malleability: svg(
    "Same payment, two IDs; SegWit keeps the ID stable",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(80, 110, "Payment", "#f0b45a")}
    ${arrow(110, 96, 168, 62, "#e0c07a")}
    ${arrow(110, 124, 168, 158, "#e0c07a")}
    ${node(210, 58, "txid 1", "#8fb4d4")}
    ${node(210, 162, "txid 2", "#8fb4d4")}
    ${arrow(240, 110, 318, 110, "#7dcea0")}
    ${node(355, 110, "SegWit", "#8fd4a8")}
    <text x="210" y="200" text-anchor="middle" fill="#f4d7a1" font-size="11">Credit the outputs, not one ID</text>`,
  ),
  sybil: svg(
    "Many fake peers are not many miners; proof of work decides consensus",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(70, 110, "Actor", "#e07a7a")}
    ${node(180, 50, "Peer", "#c9a36a")}
    ${node(180, 110, "Peer", "#c9a36a")}
    ${node(180, 170, "Peer", "#c9a36a")}
    ${arrow(210, 110, 288, 110, "#7dcea0")}
    ${node(330, 110, "PoW", "#8fd4a8")}
    <text x="210" y="205" text-anchor="middle" fill="#f4d7a1" font-size="11">Votes follow work, not sockets</text>`,
  ),
  eclipse: svg(
    "A node cut off from honest peers sees only the attacker view",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(210, 110, "Node", "#8fb4d4")}
    ${node(80, 50, "Fake", "#e07a7a")}
    ${node(80, 170, "Fake", "#e07a7a")}
    ${node(340, 50, "Honest", "#8fd4a8")}
    ${node(340, 170, "Honest", "#8fd4a8")}
    <line x1="108" y1="58" x2="182" y2="98" stroke="#e07a7a" stroke-width="2"/>
    <line x1="108" y1="162" x2="182" y2="122" stroke="#e07a7a" stroke-width="2"/>
    <line x1="238" y1="98" x2="312" y2="58" stroke="#3d6a4d" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="210" y="205" text-anchor="middle" fill="#f4d7a1" font-size="11">Keep diverse outbound peers</text>`,
  ),
  "selfish-mining": svg(
    "Withheld blocks can orphan honest work; fast relay shrinks the window",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(80, 70, "Public", "#8fb4d4")}
    ${node(180, 70, "Public", "#8fb4d4")}
    ${node(80, 160, "Private", "#e07a7a")}
    ${node(180, 160, "Private", "#e07a7a")}
    ${arrow(210, 160, 288, 110, "#e0c07a")}
    ${node(330, 110, "Tip", "#8fd4a8")}
    <text x="210" y="205" text-anchor="middle" fill="#f4d7a1" font-size="11">Honest miners need the new tip</text>`,
  ),
  majority: svg(
    "Most-work chain wins; a lasting majority can outpace honest miners",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    <rect x="40" y="50" width="150" height="28" rx="6" fill="#8fd4a8"/>
    <rect x="40" y="92" width="90" height="28" rx="6" fill="#e07a7a"/>
    <text x="200" y="70" fill="#f4d7a1" font-size="12">Honest work</text>
    <text x="140" y="112" fill="#f4d7a1" font-size="12">Attacker</text>
    ${node(320, 80, "Chain", "#f0b45a")}
    <text x="210" y="170" text-anchor="middle" fill="#f4d7a1" font-size="11">Confirmations raise rewrite cost</text>
    <text x="210" y="192" text-anchor="middle" fill="#c9b48a" font-size="11">Bitcoin has not had a successful 51% rewrite</text>`,
  ),
  routing: svg(
    "A hijacked Internet path can delay or isolate block delivery",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(70, 110, "Miner", "#f0b45a")}
    ${arrow(100, 110, 158, 110, "#7dcea0")}
    ${node(200, 110, "ISP", "#8fb4d4")}
    ${arrow(230, 96, 288, 62, "#e07a7a")}
    ${arrow(230, 124, 288, 158, "#7dcea0")}
    ${node(330, 58, "Hijack", "#e07a7a")}
    ${node(330, 162, "Node", "#8fd4a8")}
    <text x="210" y="205" text-anchor="middle" fill="#f4d7a1" font-size="11">Diverse paths keep blocks moving</text>`,
  ),
  inflation: svg(
    "Invalid inflation is rejected; upgraded nodes keep the valid chain",
    `${DEFS}
    <rect width="420" height="220" rx="16" fill="#141b14"/>
    ${node(80, 110, "Block", "#e07a7a")}
    ${arrow(110, 110, 168, 110, "#e0c07a")}
    ${node(210, 110, "Check", "#8fb4d4")}
    ${arrow(240, 96, 298, 62, "#e07a7a")}
    ${arrow(240, 124, 298, 158, "#7dcea0")}
    ${node(340, 58, "Reject", "#e07a7a")}
    ${node(340, 162, "Accept", "#8fd4a8")}
    <text x="210" y="205" text-anchor="middle" fill="#f4d7a1" font-size="11">Hashrate cannot bless an invalid block</text>`,
  ),
};

export function briefingDiagramSvg(id: BriefingDiagramId): string {
  return DIAGRAMS[id];
}

export const OCCURRENCE_LABELS: Record<string, string> = {
  foundational: "Foundational design problem",
  "observed-on-bitcoin": "Observed on Bitcoin",
  "described-risk": "Described risk, not a confirmed mass incident",
  research: "Studied by researchers",
  theoretical: "Theoretical / incentive analysis",
  "concentration-risk": "Concentration risk, not a successful rewrite",
  "patched-vulnerability": "Patched vulnerability",
};
