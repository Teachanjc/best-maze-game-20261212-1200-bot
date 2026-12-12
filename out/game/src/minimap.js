import { wallBetween, WALL_EAST, WALL_NORTH, WALL_SOUTH, WALL_WEST } from "./maze.js";

export function drawMinimap(canvas, maze, visited, player, chalkMarks, pulsePath, seenKeys) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#efe3c0";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#8a6d3b";
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  const pad = 16;
  const cell = Math.min((w - pad * 2) / maze.cols, (h - pad * 2) / maze.rows);
  const ox = (w - cell * maze.cols) / 2;
  const oy = (h - cell * maze.rows) / 2;
  ctx.fillStyle = "rgba(43,58,107,0.10)";
  ctx.fillRect(ox, oy, cell * maze.cols, cell * maze.rows);
  for (const key of visited) {
    const parts = key.split(",");
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    ctx.fillStyle = "#2b3a6b";
    ctx.fillRect(ox + x * cell + 0.5, oy + y * cell + 0.5, cell - 1, cell - 1);
  }
  ctx.strokeStyle = "rgba(43,58,107,0.55)";
  ctx.lineWidth = 1;
  for (const key of visited) {
    const parts = key.split(",");
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    if (wallBetween(maze, x, y, { dx: 0, dy: -1, wall: WALL_NORTH })) {
      ctx.beginPath();
      ctx.moveTo(ox + x * cell, oy + y * cell);
      ctx.lineTo(ox + (x + 1) * cell, oy + y * cell);
      ctx.stroke();
    }
    if (wallBetween(maze, x, y, { dx: -1, dy: 0, wall: WALL_WEST })) {
      ctx.beginPath();
      ctx.moveTo(ox + x * cell, oy + y * cell);
      ctx.lineTo(ox + x * cell, oy + (y + 1) * cell);
      ctx.stroke();
    }
    if (x === maze.cols - 1 && wallBetween(maze, x, y, { dx: 1, dy: 0, wall: WALL_EAST })) {
      ctx.beginPath();
      ctx.moveTo(ox + (x + 1) * cell, oy + y * cell);
      ctx.lineTo(ox + (x + 1) * cell, oy + (y + 1) * cell);
      ctx.stroke();
    }
    if (y === maze.rows - 1 && wallBetween(maze, x, y, { dx: 0, dy: 1, wall: WALL_SOUTH })) {
      ctx.beginPath();
      ctx.moveTo(ox + x * cell, oy + (y + 1) * cell);
      ctx.lineTo(ox + (x + 1) * cell, oy + (y + 1) * cell);
      ctx.stroke();
    }
  }
  for (const key of maze.keys) {
    if (key.taken) continue;
    if (!seenKeys.has(key.x + "," + key.y)) continue;
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, Math.max(3, cell * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  const gx = ox + (maze.gate.x + 0.5) * cell;
  const gy = oy + (maze.gate.y + 0.5) * cell;
  ctx.fillStyle = "#0f766e";
  ctx.fillRect(gx - cell * 0.45, gy - cell * 0.45, cell * 0.9, cell * 0.9);
  ctx.fillStyle = "#fef3c7";
  ctx.font = "bold " + Math.max(8, Math.round(cell * 0.5)) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("G", gx, gy);
  if (pulsePath && pulsePath.length > 1) {
    ctx.strokeStyle = "#0e7490";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    pulsePath.forEach((step, i) => {
      const sx = ox + (step.x + 0.5) * cell;
      const sy = oy + (step.y + 0.5) * cell;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const mark of chalkMarks) {
    const mx = ox + (mark.x + 0.5) * cell;
    const my = oy + (mark.y + 0.5) * cell;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - cell * 0.3, my);
    ctx.lineTo(mx + cell * 0.3, my);
    ctx.lineTo(mx + cell * 0.1, my - cell * 0.25);
    ctx.moveTo(mx + cell * 0.3, my);
    ctx.lineTo(mx + cell * 0.1, my + cell * 0.25);
    ctx.stroke();
  }
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.arc(ox + player.x * cell, oy + player.y * cell, Math.max(4, cell * 0.45), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function minimapCompletion(visited, maze) {
  return Math.round((visited.size / (maze.cols * maze.rows)) * 100);
}
