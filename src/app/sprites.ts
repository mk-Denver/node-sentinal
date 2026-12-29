import type { LevelNode } from "../core/types";

export function drawBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#0b1418");
  sky.addColorStop(0.45, "#10180f");
  sky.addColorStop(1, "#1a140c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 18; i += 1) {
    const x = ((i * 73 + time * 8) % (width + 40)) - 20;
    const y = 36 + ((i * 47) % 120);
    drawTinyBlock(ctx, x, y, 10 + (i % 3) * 3, "#c9a36a");
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#243024";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.72);
  for (let x = 0; x <= width; x += 40) {
    ctx.lineTo(x, height * 0.72 + Math.sin(x * 0.02 + time * 0.3) * 8);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = "#c9a36a";
  ctx.lineWidth = 1;
  for (let x = 20; x < width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 20; y < height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.16 + Math.sin(time * 0.6) * 0.04;
  const glow = ctx.createRadialGradient(width * 0.84, height * 0.5, 16, width * 0.84, height * 0.5, 240);
  glow.addColorStop(0, "#f0b45a");
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export function drawCable(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  time: number,
  active: boolean,
): void {
  ctx.save();
  ctx.strokeStyle = "rgba(20, 16, 10, 0.7)";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from.x, from.y + 3);
  ctx.lineTo(to.x, to.y + 3);
  ctx.stroke();

  ctx.strokeStyle = active ? "#e0b15a" : "#8a7044";
  ctx.lineWidth = active ? 6 : 5;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 226, 160, 0.45)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const packets = active ? 4 : 2;
  for (let i = 0; i < packets; i += 1) {
    const t = (time * (active ? 0.38 : 0.16) + i / packets) % 1;
    const x = from.x + dx * t;
    const y = from.y + dy * t;
    drawTinyBlock(ctx, x - 6, y - 5, 12, active ? "#ffe1a3" : "#d7a15a");
  }
  ctx.restore();
}

export function drawNodeSprite(
  ctx: CanvasRenderingContext2D,
  node: LevelNode,
  selected: boolean,
  placeableGlow: boolean,
): void {
  const { x, y } = node.position;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 22, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (node.kind === "core") {
    drawVault(ctx);
  } else if (node.kind === "entry") {
    drawGateway(ctx);
  } else {
    drawServer(ctx, node.placeable);
  }

  if (node.placeable) {
    ctx.strokeStyle = selected ? "#fff4d6" : placeableGlow ? "#f0b45a" : "#8d7344";
    ctx.lineWidth = selected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawServer(ctx: CanvasRenderingContext2D, placeable: boolean): void {
  ctx.fillStyle = "#1a241c";
  roundRect(ctx, -18, -24, 36, 46, 6);
  ctx.fill();
  ctx.strokeStyle = placeable ? "#f0b45a" : "#6d5a3a";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#2d3b2c";
  ctx.fillRect(-13, -17, 26, 9);
  ctx.fillRect(-13, -5, 26, 9);
  ctx.fillRect(-13, 7, 26, 9);
  ctx.fillStyle = "#7dcea0";
  ctx.fillRect(8, -15, 4, 4);
  ctx.fillStyle = "#f0b45a";
  ctx.fillRect(8, -3, 4, 4);
  ctx.fillStyle = "#7dcea0";
  ctx.fillRect(8, 9, 4, 4);
  ctx.fillStyle = "#9ad0ff";
  ctx.fillRect(-10, -15, 12, 3);
}

function drawGateway(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#3a2a16";
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(18, 18);
  ctx.lineTo(-18, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#f0b45a";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = "#ffe1a3";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -8, 9, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -8, 15, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.fillStyle = "#f0b45a";
  ctx.fillRect(-3, 4, 6, 10);
}

function drawVault(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#2a2114";
  roundRect(ctx, -28, -28, 56, 56, 12);
  ctx.fill();
  ctx.strokeStyle = "#f0b45a";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "#ffe1a3";
  ctx.lineWidth = 1.5;
  roundRect(ctx, -22, -22, 44, 44, 8);
  ctx.stroke();
  ctx.fillStyle = "#f0b45a";
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a1208";
  ctx.font = "bold 16px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("B", 0, 1);
}

export function drawDefenseSprite(
  ctx: CanvasRenderingContext2D,
  typeId: string,
  x: number,
  y: number,
  cooldownRatio: number,
): void {
  ctx.save();
  ctx.translate(x, y - 34);
  ctx.fillStyle = "rgba(10,12,10,0.7)";
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  if (typeId === "pulse") {
    ctx.fillStyle = "#7ec8ff";
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(10, 9);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e8f6ff";
    ctx.fillRect(-2, -4, 4, 8);
  } else if (typeId === "beacon") {
    ctx.strokeStyle = "#e0c07a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffe1a3";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (typeId === "cannon") {
    ctx.fillStyle = "#d7a15a";
    roundRect(ctx, -12, -5, 22, 12, 3);
    ctx.fill();
    ctx.fillRect(4, -10, 12, 7);
  } else {
    ctx.fillStyle = "#c084fc";
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f3e8ff";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - cooldownRatio));
  ctx.stroke();
  ctx.restore();
}

export function drawAttackerSprite(
  ctx: CanvasRenderingContext2D,
  typeId: string,
  x: number,
  y: number,
  slowed: boolean,
  hpRatio: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 14, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (slowed) {
    ctx.strokeStyle = "rgba(224, 192, 122, 0.9)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (typeId === "sprinter") {
    ctx.fillStyle = "#ff8a5b";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, 10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe1a3";
    ctx.fillRect(-2, -2, 8, 4);
  } else if (typeId === "brute") {
    ctx.fillStyle = "#c45c4a";
    roundRect(ctx, -15, -13, 30, 26, 5);
    ctx.fill();
    ctx.strokeStyle = "#f0b45a";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f0b45a";
    ctx.fillRect(-10, -4, 20, 8);
    ctx.fillStyle = "#1a1208";
    ctx.font = "bold 9px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BLK", 0, 3);
  } else if (typeId === "shielded") {
    ctx.fillStyle = "#8b6bb5";
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(14, -5);
    ctx.lineTo(10, 13);
    ctx.lineTo(-10, 13);
    ctx.lineTo(-14, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#e9d5ff";
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = "#e07a7a";
    roundRect(ctx, -13, -9, 26, 18, 4);
    ctx.fill();
    ctx.fillStyle = "#fff4d6";
    ctx.fillRect(-8, -3, 16, 3);
    ctx.fillRect(-8, 2, 10, 2);
  }
  ctx.fillStyle = "#2b3b4d";
  ctx.fillRect(-14, -22, 28, 4);
  ctx.fillStyle = hpRatio > 0.4 ? "#7dcea0" : "#e07a7a";
  ctx.fillRect(-14, -22, 28 * hpRatio, 4);
  ctx.restore();
}

function drawTinyBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, size, size * 0.72);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(x, y, size, 2);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
