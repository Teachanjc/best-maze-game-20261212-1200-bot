import { passageOpen, WALL_EAST, WALL_NORTH, WALL_SOUTH, WALL_WEST } from "./maze.js";

const DIRS = [
  { dx: 0, dy: -1, wall: WALL_NORTH, opposite: WALL_SOUTH },
  { dx: 1, dy: 0, wall: WALL_EAST, opposite: WALL_WEST },
  { dx: 0, dy: 1, wall: WALL_SOUTH, opposite: WALL_NORTH },
  { dx: -1, dy: 0, wall: WALL_WEST, opposite: WALL_EAST },
];

export function createPlayer(start) {
  return {
    x: start.x + 0.5,
    y: start.y + 0.5,
    vx: 0,
    vy: 0,
    radius: 0.3,
    facingX: 0,
    facingY: -1,
    cellX: start.x,
    cellY: start.y,
    steps: 0,
    bob: 0,
  };
}

function collideAxis(player, maze, timeMs, axis, delta) {
  const r = player.radius;
  let next = axis === "x" ? player.x + delta : player.y + delta;
  const other = axis === "x" ? player.y : player.x;
  const otherCell = Math.floor(other);
  if (axis === "x") {
    if (delta > 0) {
      const edge = Math.floor(next + r);
      if (edge !== Math.floor(player.x + r) && edge < maze.cols) {
        const wallDir = DIRS[1];
        if (!passageOpen(maze, edge - 1, otherCell, wallDir, timeMs)) {
          next = edge - r - 0.001;
        }
      }
    } else if (delta < 0) {
      const edge = Math.floor(next - r);
      if (edge !== Math.floor(player.x - r) && edge >= 0) {
        const wallDir = DIRS[3];
        if (!passageOpen(maze, edge + 1, otherCell, wallDir, timeMs)) {
          next = edge + 1 + r + 0.001;
        }
      }
    }
  } else {
    if (delta > 0) {
      const edge = Math.floor(next + r);
      if (edge !== Math.floor(player.y + r) && edge < maze.rows) {
        const wallDir = DIRS[2];
        if (!passageOpen(maze, otherCell, edge - 1, wallDir, timeMs)) {
          next = edge - r - 0.001;
        }
      }
    } else if (delta < 0) {
      const edge = Math.floor(next - r);
      if (edge !== Math.floor(player.y - r) && edge >= 0) {
        const wallDir = DIRS[0];
        if (!passageOpen(maze, otherCell, edge + 1, wallDir, timeMs)) {
          next = edge + 1 + r + 0.001;
        }
      }
    }
  }
  return next;
}

export function updatePlayer(player, maze, input, dt, timeMs) {
  const sprinting = input.sprint ? 1 : 0;
  const speed = sprinting ? 5.4 : 3.6;
  const ax = input.x * speed * 9;
  const ay = input.y * speed * 9;
  player.vx += ax * dt;
  player.vy += ay * dt;
  const damp = Math.exp(-9 * dt);
  player.vx *= damp;
  player.vy *= damp;
  const cap = speed;
  const mag = Math.hypot(player.vx, player.vy);
  if (mag > cap) {
    player.vx = (player.vx / mag) * cap;
    player.vy = (player.vy / mag) * cap;
  }
  const beforeX = player.x;
  const beforeY = player.y;
  player.x = collideAxis(player, maze, timeMs, "x", player.vx * dt);
  player.y = collideAxis(player, maze, timeMs, "y", player.vy * dt);
  if (Math.abs(player.x - beforeX) < 0.0001 && Math.abs(player.vx) > 0.5) player.vx = 0;
  if (Math.abs(player.y - beforeY) < 0.0001 && Math.abs(player.vy) > 0.5) player.vy = 0;
  if (Math.abs(input.x) > 0.1 || Math.abs(input.y) > 0.1) {
    const len = Math.hypot(input.x, input.y) || 1;
    player.facingX = input.x / len;
    player.facingY = input.y / len;
  }
  player.bob += Math.hypot(player.vx, player.vy) * dt * 2.2;
  const cellX = Math.floor(player.x);
  const cellY = Math.floor(player.y);
  let entered = null;
  if (cellX !== player.cellX || cellY !== player.cellY) {
    player.cellX = cellX;
    player.cellY = cellY;
    player.steps++;
    entered = { x: cellX, y: cellY };
  }
  return { entered, sprinting: sprinting === 1, moving: mag > 0.4 };
}

export function drawPlayer(ctx, player, cell, originX, originY, timeMs) {
  const px = originX + player.x * cell;
  const py = originY + player.y * cell;
  const bob = Math.sin(player.bob * 6) * cell * 0.03;
  const leanX = player.facingX * cell * 0.1;
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.3, cell * 0.26, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3b2d5c";
  ctx.beginPath();
  ctx.arc(0, 0, cell * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b4480";
  ctx.beginPath();
  ctx.moveTo(-cell * 0.3, -cell * 0.05);
  ctx.quadraticCurveTo(0, -cell * 0.62, cell * 0.3, -cell * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f6d8a8";
  ctx.beginPath();
  ctx.arc(0, -cell * 0.02, cell * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd977";
  ctx.strokeStyle = "#8a5a1e";
  ctx.lineWidth = Math.max(1.5, cell * 0.04);
  const lx = leanX + cell * 0.3;
  const ly = cell * 0.12 + Math.sin(timeMs / 300) * cell * 0.04;
  ctx.beginPath();
  ctx.moveTo(cell * 0.14, cell * 0.05);
  ctx.lineTo(lx, ly - cell * 0.06);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(lx, ly, cell * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(lx, ly, cell * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
