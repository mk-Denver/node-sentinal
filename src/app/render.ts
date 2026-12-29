import { attackerPosition, requireNode } from "../core/graph";
import type { Catalogs, GameSnapshot, LevelDef } from "../core/types";
import {
  drawAttackerSprite,
  drawBackdrop,
  drawCable,
  drawDefenseSprite,
  drawNodeSprite,
} from "./sprites";

const NODE_RADIUS = 26;

export const PLAYFIELD = { width: 960, height: 540 };

export interface ShotFlash {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  kind: string;
  life: number;
}

export interface BurstFlash {
  x: number;
  y: number;
  life: number;
  color: string;
}

export interface RenderFx {
  time: number;
  shots: ShotFlash[];
  bursts: BurstFlash[];
  coreFlash: number;
}

export function drawGame(
  ctx: CanvasRenderingContext2D,
  level: LevelDef,
  snapshot: GameSnapshot,
  catalogs: Catalogs,
  selectedNodeId: string | null,
  fx: RenderFx,
): void {
  drawBackdrop(ctx, PLAYFIELD.width, PLAYFIELD.height, fx.time);

  const combat = snapshot.phase === "combat";
  for (const edge of level.edges) {
    const from = requireNode(level, edge.from).position;
    const to = requireNode(level, edge.to).position;
    drawCable(ctx, from, to, fx.time, combat);
  }

  for (const defense of snapshot.defenses) {
    const defenseType = catalogs.defenses[defense.typeId];
    const node = requireNode(level, defense.nodeId);
    if (!defenseType) {
      continue;
    }
    ctx.beginPath();
    ctx.fillStyle = "rgba(240, 180, 90, 0.07)";
    ctx.strokeStyle = "rgba(240, 180, 90, 0.28)";
    ctx.lineWidth = 1;
    ctx.arc(node.position.x, node.position.y, defenseType.range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const node of level.nodes) {
    drawNodeSprite(ctx, node, selectedNodeId === node.id, snapshot.phase === "prep");
    ctx.fillStyle = "#f4e6c8";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(labelFor(node.kind), node.position.x, node.position.y + 44);
  }

  for (const defense of snapshot.defenses) {
    const node = requireNode(level, defense.nodeId);
    const defenseType = catalogs.defenses[defense.typeId];
    const interval = defenseType?.fireInterval ?? 1;
    drawDefenseSprite(
      ctx,
      defense.typeId,
      node.position.x,
      node.position.y,
      Math.min(1, defense.cooldown / interval),
    );
  }

  for (const attacker of snapshot.attackers) {
    const position = attackerPosition(level, attacker);
    const hpRatio = attacker.maxHp === 0 ? 0 : attacker.hp / attacker.maxHp;
    drawAttackerSprite(
      ctx,
      attacker.typeId,
      position.x,
      position.y,
      attacker.slowRemaining > 0,
      hpRatio,
    );
    const attackerType = catalogs.attackers[attacker.typeId];
    if (attackerType && snapshot.attackers.length <= 4) {
      ctx.fillStyle = "#f4e6c8";
      ctx.font = "10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(attackerType.name, position.x, position.y + 28);
    }
  }

  for (const shot of fx.shots) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, shot.life);
    ctx.strokeStyle = shot.kind === "beacon" ? "#e0c07a" : shot.kind === "burst" ? "#c084fc" : "#fff1c2";
    ctx.lineWidth = shot.kind === "cannon" ? 5 : 3;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(shot.fromX, shot.fromY);
    ctx.lineTo(shot.toX, shot.toY);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(shot.toX, shot.toY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const burst of fx.bursts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, burst.life);
    ctx.strokeStyle = burst.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, 10 + (1 - burst.life) * 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const core = level.nodes.find((node) => node.kind === "core");
  if (core) {
    const ratio = snapshot.coreMaxHp === 0 ? 0 : snapshot.coreHp / snapshot.coreMaxHp;
    ctx.save();
    ctx.strokeStyle = fx.coreFlash > 0 ? "#e07a7a" : "#7dcea0";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(core.position.x, core.position.y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
    ctx.restore();
  }

  drawHudOverlay(ctx, snapshot);
}

function drawHudOverlay(ctx: CanvasRenderingContext2D, snapshot: GameSnapshot): void {
  ctx.save();
  ctx.fillStyle = "rgba(12, 16, 12, 0.72)";
  roundPanel(ctx, 16, 14, 250, 54);
  ctx.fill();
  ctx.fillStyle = "#f4e6c8";
  ctx.font = "12px Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Credits  ${snapshot.credits}`, 28, 36);
  ctx.fillText(`Wave  ${Math.min(snapshot.waveIndex + 1, snapshot.waveCount)} / ${snapshot.waveCount}`, 28, 54);
  const hpRatio = snapshot.coreMaxHp === 0 ? 0 : snapshot.coreHp / snapshot.coreMaxHp;
  ctx.fillStyle = "#2b3b4d";
  ctx.fillRect(140, 42, 110, 8);
  ctx.fillStyle = hpRatio > 0.35 ? "#7dcea0" : "#e07a7a";
  ctx.fillRect(140, 42, 110 * hpRatio, 8);
  ctx.restore();
}

function roundPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.arcTo(x + w, y, x + w, y + h, 10);
  ctx.arcTo(x + w, y + h, x, y + h, 10);
  ctx.arcTo(x, y + h, x, y, 10);
  ctx.arcTo(x, y, x + w, y, 10);
  ctx.closePath();
}

function labelFor(kind: LevelDef["nodes"][number]["kind"]): string {
  if (kind === "entry") {
    return "Peer gate";
  }
  if (kind === "core") {
    return "Ledger";
  }
  return "Full node";
}

export function hitNode(level: LevelDef, x: number, y: number): string | null {
  for (const node of level.nodes) {
    const dx = node.position.x - x;
    const dy = node.position.y - y;
    if (Math.hypot(dx, dy) <= NODE_RADIUS + 6) {
      return node.id;
    }
  }
  return null;
}
