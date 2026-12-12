import { makeRng, shuffleList } from "./random.js";

export const WALL_NORTH = 1;
export const WALL_EAST = 2;
export const WALL_SOUTH = 4;
export const WALL_WEST = 8;

const DIRS = [
  { dx: 0, dy: -1, wall: WALL_NORTH, opposite: WALL_SOUTH },
  { dx: 1, dy: 0, wall: WALL_EAST, opposite: WALL_WEST },
  { dx: 0, dy: 1, wall: WALL_SOUTH, opposite: WALL_NORTH },
  { dx: -1, dy: 0, wall: WALL_WEST, opposite: WALL_EAST },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function cellInside(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function wallBetween(maze, x, y, dir) {
  if (!cellInside(maze, x, y)) return true;
  return (maze.walls[cellIndex(maze, x, y)] & dir.wall) !== 0;
}

export function turnstileBlocking(maze, x, y, dir, timeMs) {
  for (const gate of maze.turnstiles) {
    if (gate.x === x && gate.y === y && gate.dir === dir.wall) {
      const cycle = Math.floor(timeMs / 4200 + gate.phase) % 2;
      return cycle === 0;
    }
    if (gate.x === x + dir.dx && gate.y === y + dir.dy && gate.dir === dir.opposite) {
      const cycle = Math.floor(timeMs / 4200 + gate.phase) % 2;
      return cycle === 0;
    }
  }
  return false;
}

export function passageOpen(maze, x, y, dir, timeMs) {
  if (wallBetween(maze, x, y, dir)) {
    const isTurnstile = maze.turnstiles.some(
      (g) => (g.x === x && g.y === y && g.dir === dir.wall) || (g.x === x + dir.dx && g.y === y + dir.dy && g.dir === dir.opposite)
    );
    if (!isTurnstile) return false;
    return !turnstileBlocking(maze, x, y, dir, timeMs);
  }
  return true;
}

export function isTurnstileWall(maze, x, y, dir) {
  return maze.turnstiles.some(
    (g) => (g.x === x && g.y === y && g.dir === dir.wall) || (g.x === x + dir.dx && g.y === y + dir.dy && g.dir === dir.opposite)
  );
}

export function bfsDistances(maze, startX, startY) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: startX, y: startY }];
  dist[cellIndex(maze, startX, startY)] = 0;
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const d = dist[cellIndex(maze, cur.x, cur.y)];
    for (const dir of DIRS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      if (!cellInside(maze, nx, ny)) continue;
      if (wallBetween(maze, cur.x, cur.y, dir) && !isTurnstileWall(maze, cur.x, cur.y, dir)) continue;
      if (dist[cellIndex(maze, nx, ny)] !== -1) continue;
      dist[cellIndex(maze, nx, ny)] = d + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function bfsPath(maze, fromX, fromY, toX, toY) {
  if (fromX === toX && fromY === toY) return [{ x: fromX, y: fromY }];
  const prev = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: fromX, y: fromY }];
  prev[cellIndex(maze, fromX, fromY)] = cellIndex(maze, fromX, fromY);
  let head = 0;
  let found = false;
  while (head < queue.length && !found) {
    const cur = queue[head++];
    for (const dir of DIRS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      if (!cellInside(maze, nx, ny)) continue;
      if (wallBetween(maze, cur.x, cur.y, dir) && !isTurnstileWall(maze, cur.x, cur.y, dir)) continue;
      if (prev[cellIndex(maze, nx, ny)] !== -1) continue;
      prev[cellIndex(maze, nx, ny)] = cellIndex(maze, cur.x, cur.y);
      if (nx === toX && ny === toY) {
        found = true;
        break;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  if (prev[cellIndex(maze, toX, toY)] === -1) return [];
  const path = [];
  let cur = cellIndex(maze, toX, toY);
  while (true) {
    path.push({ x: cur % maze.cols, y: Math.floor(cur / maze.cols) });
    if (cur === cellIndex(maze, fromX, fromY)) break;
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

function carveBacktracker(maze, rng) {
  const visited = new Uint8Array(maze.cols * maze.rows);
  const stack = [{ x: 0, y: maze.rows - 1 }];
  visited[cellIndex(maze, 0, maze.rows - 1)] = 1;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = shuffleList(rng, DIRS.slice()).filter((dir) => {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      return cellInside(maze, nx, ny) && !visited[cellIndex(maze, nx, ny)];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[0];
    const nx = cur.x + dir.dx;
    const ny = cur.y + dir.dy;
    maze.walls[cellIndex(maze, cur.x, cur.y)] &= ~dir.wall;
    maze.walls[cellIndex(maze, nx, ny)] &= ~dir.opposite;
    visited[cellIndex(maze, nx, ny)] = 1;
    stack.push({ x: nx, y: ny });
  }
}

function carveExtraLoops(maze, rng, count) {
  let carved = 0;
  let tries = 0;
  while (carved < count && tries < count * 40) {
    tries++;
    const x = 1 + Math.floor(rng() * (maze.cols - 2));
    const y = 1 + Math.floor(rng() * (maze.rows - 2));
    const dir = DIRS[Math.floor(rng() * DIRS.length)];
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (!cellInside(maze, nx, ny)) continue;
    if (!wallBetween(maze, x, y, dir)) continue;
    if (x === 0 && y === maze.rows - 1) continue;
    if (nx === maze.cols - 1 && ny === 0) continue;
    maze.walls[cellIndex(maze, x, y)] &= ~dir.wall;
    maze.walls[cellIndex(maze, nx, ny)] &= ~dir.opposite;
    carved++;
  }
}

function pickDeadEnds(maze, dist, count, minDist) {
  const ends = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      let openings = 0;
      for (const dir of DIRS) if (!wallBetween(maze, x, y, dir)) openings++;
      if (openings !== 1) continue;
      if (x === 0 && y === maze.rows - 1) continue;
      if (x === maze.cols - 1 && y === 0) continue;
      const d = dist[cellIndex(maze, x, y)];
      if (d < minDist) continue;
      ends.push({ x, y, d });
    }
  }
  ends.sort((a, b) => b.d - a.d);
  const picked = [];
  for (const end of ends) {
    if (picked.length >= count) break;
    if (picked.some((p) => Math.abs(p.x - end.x) + Math.abs(p.y - end.y) < 4)) continue;
    picked.push(end);
  }
  return picked;
}

export function generateMaze(cols, rows, seed, options) {
  const rng = makeRng(seed);
  const maze = {
    cols,
    rows,
    walls: new Uint8Array(cols * rows).fill(15),
    start: { x: 0, y: rows - 1 },
    gate: { x: cols - 1, y: 0 },
    keys: [],
    flasks: [],
    thorns: [],
    turnstiles: [],
  };
  carveBacktracker(maze, rng);
  carveExtraLoops(maze, rng, options.loops || 0);
  const dist = bfsDistances(maze, maze.start.x, maze.start.y);
  const keySpots = pickDeadEnds(maze, dist, options.keys || 1, 6);
  maze.keys = keySpots.map((spot, i) => ({ x: spot.x, y: spot.y, id: i, taken: false }));
  let guard = 0;
  while (maze.flasks.length < (options.flasks || 0) && guard < 400) {
    guard++;
    const x = Math.floor(rng() * cols);
    const y = Math.floor(rng() * rows);
    if (dist[cellIndex(maze, x, y)] < 5) continue;
    if (maze.keys.some((k) => k.x === x && k.y === y)) continue;
    if (maze.flasks.some((f) => f.x === x && f.y === y)) continue;
    if (x === maze.gate.x && y === maze.gate.y) continue;
    maze.flasks.push({ x, y, taken: false });
  }
  const thornSpots = pickDeadEnds(maze, dist, options.thorns || 0, 4).filter(
    (s) => !maze.keys.some((k) => k.x === s.x && k.y === s.y)
  );
  maze.thorns = thornSpots.map((s) => ({ x: s.x, y: s.y, sprung: false }));
  let turnGuard = 0;
  while (maze.turnstiles.length < (options.turnstiles || 0) && turnGuard < 400) {
    turnGuard++;
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    const dir = DIRS[Math.floor(rng() * 2) + 1];
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (!cellInside(maze, nx, ny)) continue;
    if (wallBetween(maze, x, y, dir)) continue;
    if (maze.turnstiles.some((g) => (g.x === x && g.y === y) || (g.x === nx && g.y === ny))) continue;
    maze.walls[cellIndex(maze, x, y)] |= dir.wall;
    maze.walls[cellIndex(maze, nx, ny)] |= dir.opposite;
    maze.turnstiles.push({ x, y, dir: dir.wall, phase: Math.floor(rng() * 2) });
  }
  return maze;
}

export function drawMazeWalls(ctx, maze, cell, originX, originY, palette, timeMs) {
  ctx.lineCap = "round";
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = originX + x * cell;
      const py = originY + y * cell;
      const w = maze.walls[cellIndex(maze, x, y)];
      ctx.strokeStyle = palette.wall;
      ctx.lineWidth = Math.max(3, cell * 0.14);
      if (w & WALL_NORTH) {
        ctx.beginPath();
        ctx.moveTo(px - 1, py);
        ctx.lineTo(px + cell + 1, py);
        ctx.stroke();
      }
      if (w & WALL_WEST) {
        ctx.beginPath();
        ctx.moveTo(px, py - 1);
        ctx.lineTo(px, py + cell + 1);
        ctx.stroke();
      }
      if (x === maze.cols - 1 && w & WALL_EAST) {
        ctx.beginPath();
        ctx.moveTo(px + cell, py - 1);
        ctx.lineTo(px + cell, py + cell + 1);
        ctx.stroke();
      }
      if (y === maze.rows - 1 && w & WALL_SOUTH) {
        ctx.beginPath();
        ctx.moveTo(px - 1, py + cell);
        ctx.lineTo(px + cell + 1, py + cell);
        ctx.stroke();
      }
    }
  }
  for (const gate of maze.turnstiles) {
    const dir = DIRS.find((d) => d.wall === gate.dir);
    const closed = turnstileBlocking(maze, gate.x, gate.y, dir, timeMs);
    const cx = originX + (gate.x + (dir.dx > 0 ? 1 : 0)) * cell;
    const cy = originY + (gate.y + (dir.dy > 0 ? 1 : 0)) * cell;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = closed ? "#b8862e" : "#5ec8b8";
    ctx.lineWidth = Math.max(4, cell * 0.2);
    ctx.beginPath();
    if (dir.dx !== 0) {
      ctx.moveTo(0, -cell * 0.5);
      ctx.lineTo(0, cell * 0.5);
    } else {
      ctx.moveTo(-cell * 0.5, 0);
      ctx.lineTo(cell * 0.5, 0);
    }
    ctx.stroke();
    ctx.fillStyle = "#d9a441";
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, cell * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
