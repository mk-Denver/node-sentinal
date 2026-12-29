import { attackerPosition, requireNode } from "../core/graph";
import type { Catalogs, GameSnapshot, LevelDef } from "../core/types";

const NODE_RADIUS = 16;

export const PLAYFIELD = { width: 960, height: 540 };

export function drawGame(
  ctx: CanvasRenderingContext2D,
  level: LevelDef,
  snapshot: GameSnapshot,
  catalogs: Catalogs,
  selectedNodeId: string | null,
): void {
  ctx.clearRect(0, 0, PLAYFIELD.width, PLAYFIELD.height);
  ctx.fillStyle = "#101820";
  ctx.fillRect(0, 0, PLAYFIELD.width, PLAYFIELD.height);

  ctx.strokeStyle = "#35506a";
  ctx.lineWidth = 4;
  for (const edge of level.edges) {
    const from = requireNode(level, edge.from).position;
    const to = requireNode(level, edge.to).position;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  for (const defense of snapshot.defenses) {
    const defenseType = catalogs.defenses[defense.typeId];
    const node = requireNode(level, defense.nodeId);
    if (!defenseType) {
      continue;
    }
    ctx.beginPath();
    ctx.fillStyle = "rgba(108, 182, 255, 0.08)";
    ctx.strokeStyle = "rgba(108, 182, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.arc(node.position.x, node.position.y, defenseType.range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const node of level.nodes) {
    ctx.beginPath();
    ctx.fillStyle = nodeColor(node.kind);
    ctx.arc(node.position.x, node.position.y, NODE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    if (node.placeable) {
      ctx.strokeStyle = selectedNodeId === node.id ? "#f4f7fb" : "#8fb4d4";
      ctx.lineWidth = selectedNodeId === node.id ? 3 : 2;
      ctx.stroke();
    }
    const defense = snapshot.defenses.find((entry) => entry.nodeId === node.id);
    if (defense) {
      ctx.fillStyle = "#0e141b";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(defense.typeId.slice(0, 1).toUpperCase(), node.position.x, node.position.y + 4);
    }
  }

  for (const attacker of snapshot.attackers) {
    const position = attackerPosition(level, attacker);
    const attackerType = catalogs.attackers[attacker.typeId];
    ctx.beginPath();
    ctx.fillStyle = attacker.slowRemaining > 0 ? "#e0c07a" : "#e07a7a";
    ctx.arc(position.x, position.y, 8, 0, Math.PI * 2);
    ctx.fill();
    const hpRatio = attacker.maxHp === 0 ? 0 : attacker.hp / attacker.maxHp;
    ctx.fillStyle = "#2b3b4d";
    ctx.fillRect(position.x - 10, position.y - 16, 20, 3);
    ctx.fillStyle = "#7dcea0";
    ctx.fillRect(position.x - 10, position.y - 16, 20 * hpRatio, 3);
    if (attackerType) {
      ctx.fillStyle = "#d7e3ef";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(attackerType.name.slice(0, 2), position.x, position.y + 20);
    }
  }
}

export function hitNode(
  level: LevelDef,
  x: number,
  y: number,
): string | null {
  for (const node of level.nodes) {
    const dx = node.position.x - x;
    const dy = node.position.y - y;
    if (Math.hypot(dx, dy) <= NODE_RADIUS + 4) {
      return node.id;
    }
  }
  return null;
}

function nodeColor(kind: LevelDef["nodes"][number]["kind"]): string {
  if (kind === "entry") {
    return "#d7a15a";
  }
  if (kind === "core") {
    return "#7dcea0";
  }
  return "#6cb6ff";
}
