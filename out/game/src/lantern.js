export function drawFloor(ctx, maze, cell, originX, originY, palette, visited) {
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const key = x + "," + y;
      ctx.fillStyle = (x + y) % 2 === 0 ? palette.floor : palette.floorAlt;
      ctx.fillRect(originX + x * cell, originY + y * cell, cell + 1, cell + 1);
      if (visited.has(key)) {
        ctx.fillStyle = "rgba(43,58,107,0.08)";
        ctx.fillRect(originX + x * cell, originY + y * cell, cell + 1, cell + 1);
      }
    }
  }
  const gx = originX + maze.gate.x * cell;
  const gy = originY + maze.gate.y * cell;
  ctx.fillStyle = "#0f766e";
  ctx.fillRect(gx, gy, cell, cell);
  ctx.fillStyle = "#14b8a6";
  ctx.fillRect(gx + cell * 0.12, gy + cell * 0.12, cell * 0.76, cell * 0.76);
  ctx.strokeStyle = "#d9a441";
  ctx.lineWidth = Math.max(2, cell * 0.06);
  ctx.strokeRect(gx + cell * 0.2, gy + cell * 0.2, cell * 0.6, cell * 0.6);
  ctx.fillStyle = "#fef3c7";
  ctx.font = "bold " + Math.round(cell * 0.42) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", gx + cell * 0.5, gy + cell * 0.5);
}

export function drawPickups(ctx, maze, cell, originX, originY, timeMs) {
  for (const key of maze.keys) {
    if (key.taken) continue;
    const cx = originX + (key.x + 0.5) * cell;
    const cy = originY + (key.y + 0.5) * cell + Math.sin(timeMs / 400 + key.id) * cell * 0.05;
    drawStarKey(ctx, cx, cy, cell * 0.34);
  }
  for (const flask of maze.flasks) {
    if (flask.taken) continue;
    const cx = originX + (flask.x + 0.5) * cell;
    const cy = originY + (flask.y + 0.5) * cell;
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(cx - cell * 0.05, cy - cell * 0.28, cell * 0.1, cell * 0.14);
    ctx.fillStyle = "#fef3c7";
    ctx.font = "bold " + Math.round(cell * 0.22) + "px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OIL", cx, cy + cell * 0.02);
  }
  for (const thorn of maze.thorns) {
    if (thorn.sprung) continue;
    const cx = originX + (thorn.x + 0.5) * cell;
    const cy = originY + (thorn.y + 0.5) * cell;
    ctx.strokeStyle = "#b91c1c";
    ctx.lineWidth = Math.max(2, cell * 0.06);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * cell * 0.1, cy + Math.sin(a) * cell * 0.1);
      ctx.lineTo(cx + Math.cos(a) * cell * 0.34, cy + Math.sin(a) * cell * 0.34);
      ctx.stroke();
    }
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawStarKey(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "#f59e0b";
  ctx.strokeStyle = "#92400e";
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawGateLocked(ctx, maze, cell, originX, originY, keysLeft, timeMs) {
  if (keysLeft === 0) return;
  const gx = originX + (maze.gate.x + 0.5) * cell;
  const gy = originY + (maze.gate.y + 0.5) * cell;
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.85)";
  ctx.font = "bold " + Math.round(cell * 0.3) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = "LOCKED " + keysLeft + " KEY" + (keysLeft > 1 ? "S" : "");
  const w = ctx.measureText(label).width + cell * 0.5;
  const labelX = Math.max(w / 2 + 4, Math.min(932 - w / 2, gx));
  const labelY = maze.gate.y === 0 ? gy + cell * 0.85 : gy - cell * 0.85;
  ctx.fillRect(labelX - w / 2, labelY, w, cell * 0.42);
  ctx.fillStyle = "#fcd34d";
  ctx.fillText(label, labelX, labelY + cell * 0.21);
  ctx.restore();
}

export function drawLanternGlow(ctx, player, cell, originX, originY, radiusCells, mouse, width, height) {
  const px = originX + player.x * cell + (mouse.x - 0.5) * cell * 0.5;
  const py = originY + player.y * cell + (mouse.y - 0.5) * cell * 0.5;
  const radius = radiusCells * cell;
  const grad = ctx.createRadialGradient(px, py, radius * 0.15, px, py, radius);
  grad.addColorStop(0, "rgba(255,214,120,0.20)");
  grad.addColorStop(0.55, "rgba(255,190,90,0.06)");
  grad.addColorStop(1, "rgba(10,10,30,0.32)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  const edge = ctx.createRadialGradient(px, py, radius * 0.8, px, py, radius * 1.6);
  edge.addColorStop(0, "rgba(10,10,30,0)");
  edge.addColorStop(1, "rgba(8,8,24,0.28)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, width, height);
}

export function drawLowOilVignette(ctx, oil, width, height, timeMs) {
  if (oil >= 30) return;
  const strength = (30 - oil) / 30;
  const pulse = 0.5 + 0.5 * Math.sin(timeMs / 350);
  const alpha = 0.25 + strength * 0.45 + pulse * 0.08 * strength;
  const grad = ctx.createRadialGradient(width / 2, height / 2, height * 0.32, width / 2, height / 2, height * 0.75);
  grad.addColorStop(0, "rgba(120,20,10,0)");
  grad.addColorStop(1, "rgba(120,20,10," + alpha.toFixed(2) + ")");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

export function drawFootprints(ctx, prints, cell, originX, originY) {
  for (const p of prints) {
    ctx.fillStyle = "rgba(43,58,107," + (p.life * 0.22).toFixed(2) + ")";
    ctx.beginPath();
    ctx.arc(originX + p.x * cell, originY + p.y * cell, cell * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
}
