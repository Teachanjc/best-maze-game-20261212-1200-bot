import { bfsPath } from "./maze.js";

export function createTools(level) {
  return {
    chalk: level.num >= 2 ? 6 : 3,
    chalkMax: 8,
    marks: [],
    pulseCharges: level.num >= 3 ? 3 : 1,
    pulseMax: 3,
    pulsePath: null,
    pulseUntil: 0,
    pulseCooldownUntil: 0,
  };
}

export function dropChalkMark(tools, maze, cellX, cellY, playerX, playerY) {
  if (tools.chalk <= 0) return false;
  const dist = Math.abs(cellX - Math.floor(playerX)) + Math.abs(cellY - Math.floor(playerY));
  if (dist > 3) return false;
  if (cellX < 0 || cellY < 0 || cellX >= maze.cols || cellY >= maze.rows) return false;
  if (tools.marks.some((m) => m.x === cellX && m.y === cellY)) return false;
  tools.chalk--;
  tools.marks.push({ x: cellX, y: cellY });
  return true;
}

export function fireCompassPulse(tools, maze, player, nowMs) {
  if (tools.pulseCharges <= 0) return null;
  if (nowMs < tools.pulseCooldownUntil) return null;
  const remainingKeys = maze.keys.filter((k) => !k.taken);
  let target = null;
  let best = Infinity;
  for (const key of remainingKeys) {
    const path = bfsPath(maze, Math.floor(player.x), Math.floor(player.y), key.x, key.y);
    if (path.length > 0 && path.length < best) {
      best = path.length;
      target = path;
    }
  }
  if (!target) {
    target = bfsPath(maze, Math.floor(player.x), Math.floor(player.y), maze.gate.x, maze.gate.y);
  }
  if (!target || target.length < 2) return null;
  tools.pulseCharges--;
  tools.pulsePath = target.slice(0, 9);
  tools.pulseUntil = nowMs + 3200;
  tools.pulseCooldownUntil = nowMs + 1500;
  return tools.pulsePath;
}

export function pulseActive(tools, nowMs) {
  if (!tools.pulsePath) return false;
  if (nowMs > tools.pulseUntil) {
    tools.pulsePath = null;
    return false;
  }
  return true;
}

export function drawChalkMarks(ctx, marks, cell, originX, originY) {
  for (const mark of marks) {
    const cx = originX + (mark.x + 0.5) * cell;
    const cy = originY + (mark.y + 0.5) * cell;
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = Math.max(2, cell * 0.07);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - cell * 0.32, cy);
    ctx.lineTo(cx + cell * 0.32, cy);
    ctx.lineTo(cx + cell * 0.1, cy - cell * 0.24);
    ctx.moveTo(cx + cell * 0.32, cy);
    ctx.lineTo(cx + cell * 0.1, cy + cell * 0.24);
    ctx.stroke();
  }
}

export function drawPulsePath(ctx, pulsePath, cell, originX, originY, nowMs, until) {
  if (!pulsePath || pulsePath.length < 2) return;
  const fade = Math.max(0, Math.min(1, (until - nowMs) / 1200));
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.65 * fade;
  ctx.strokeStyle = "#0e7490";
  ctx.lineWidth = Math.max(3, cell * 0.09);
  ctx.setLineDash([cell * 0.18, cell * 0.22]);
  ctx.lineDashOffset = -(nowMs / 40) % (cell * 0.4);
  ctx.beginPath();
  pulsePath.forEach((step, i) => {
    const sx = originX + (step.x + 0.5) * cell;
    const sy = originY + (step.y + 0.5) * cell;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const last = pulsePath[pulsePath.length - 1];
  const lx = originX + (last.x + 0.5) * cell;
  const ly = originY + (last.y + 0.5) * cell;
  ctx.fillStyle = "#0891b2";
  ctx.beginPath();
  ctx.arc(lx, ly, cell * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBeaconPulse(ctx, gate, cell, originX, originY, timeMs) {
  const gx = originX + (gate.x + 0.5) * cell;
  const gy = originY + (gate.y + 0.5) * cell;
  const phase = (timeMs % 1600) / 1600;
  const r = cell * (0.5 + phase * 2.2);
  ctx.save();
  ctx.globalAlpha = 0.7 * (1 - phase);
  ctx.strokeStyle = "#14b8a6";
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.beginPath();
  ctx.arc(gx, gy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
