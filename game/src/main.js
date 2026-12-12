import { generateMaze, bfsPath, cellIndex, drawMazeWalls } from "./maze.js";
import { LEVELS, chapterPalette, levelSeed, loadProgress, saveProgress, starsForResult } from "./levels.js";
import { createPlayer, updatePlayer, drawPlayer } from "./player.js";
import { drawFloor, drawPickups, drawGateLocked, drawLanternGlow, drawLowOilVignette, drawFootprints } from "./lantern.js";
import { drawMinimap, minimapCompletion } from "./minimap.js";
import { createTools, dropChalkMark, fireCompassPulse, pulseActive, drawChalkMarks, drawPulsePath, drawBeaconPulse } from "./tools.js";
import { createSoundEngine, ensureAudio, setMuted, playStepSound, playKeyChime, playGateClank, playPulseHum, playThornBuzz, playWinFanfare, playLoseTone } from "./sound.js";
import { formatTime, updateHud, buildAtlas, showScreen, fillResults, fillGameOver } from "./hud.js";
import { hashSeed, makeRng } from "./random.js";

const canvas = document.getElementById("maze-canvas");
const ctx = canvas.getContext("2d");
const mapCanvas = document.getElementById("minimap-canvas");
const params = new URLSearchParams(location.search);
const sound = createSoundEngine();

const els = {
  hud: document.getElementById("hud"),
  levelLabel: document.getElementById("hud-level"),
  timer: document.getElementById("hud-timer"),
  steps: document.getElementById("hud-steps"),
  oilFill: document.getElementById("oil-fill"),
  oilText: document.getElementById("oil-text"),
  keys: document.getElementById("hud-keys"),
  keysLabel: document.getElementById("hud-keys-label"),
  chalk: document.getElementById("hud-chalk"),
  pulse: document.getElementById("hud-pulse"),
  muteBtn: document.getElementById("btn-mute"),
  titleScreen: document.getElementById("screen-title"),
  pauseScreen: document.getElementById("screen-pause"),
  resultsScreen: document.getElementById("screen-results"),
  overScreen: document.getElementById("screen-over"),
  atlasGrid: document.getElementById("atlas-grid"),
  resultTitle: document.getElementById("result-title"),
  resultStars: document.getElementById("result-stars"),
  resultTime: document.getElementById("result-time"),
  resultSteps: document.getElementById("result-steps"),
  resultOil: document.getElementById("result-oil"),
  resultMap: document.getElementById("result-map"),
  resultPar: document.getElementById("result-par"),
  overTitle: document.getElementById("over-title"),
  overText: document.getElementById("over-text"),
  toast: document.getElementById("toast"),
  hint: document.getElementById("hint-line"),
  selftest: document.getElementById("selftest"),
};

const progress = loadProgress();
let toastUntil = 0;
let gateShakeUntil = 0;

function showToast(text, ms) {
  els.toast.textContent = text;
  els.toast.classList.remove("hidden");
  toastUntil = performance.now() + ms;
}

function hideToastIfDue(now) {
  if (now > toastUntil) els.toast.classList.add("hidden");
}

function makeState(levelNum) {
  const level = LEVELS[levelNum - 1];
  const maze = generateMaze(level.cols, level.rows, levelSeed(levelNum), level);
  const player = createPlayer(maze.start);
  const visited = new Set();
  visited.add(maze.start.x + "," + maze.start.y);
  return {
    screen: "play",
    level,
    maze,
    player,
    tools: createTools(level),
    visited,
    seenKeys: new Set(),
    oil: level.oil,
    elapsed: 0,
    prints: [],
    confetti: [],
    beaconShown: false,
    gateOpened: false,
    lastResult: null,
    timeScale: 1,
  };
}

let state = makeState(1);

function mazeLayout(maze) {
  const areaW = 936;
  const areaH = 656;
  const cell = Math.min((areaW - 24) / maze.cols, (areaH - 24) / maze.rows);
  const originX = 12 + (areaW - cell * maze.cols) / 2;
  const originY = 76 + (areaH - cell * maze.rows) / 2;
  return { cell, originX, originY };
}

function markSeenKeys() {
  for (const key of state.maze.keys) {
    if (key.taken) continue;
    for (const cellKey of state.visited) {
      const parts = cellKey.split(",");
      const dx = Math.abs(Number(parts[0]) - key.x);
      const dy = Math.abs(Number(parts[1]) - key.y);
      if (dx + dy <= 2) {
        state.seenKeys.add(key.x + "," + key.y);
        break;
      }
    }
  }
}

function collectAtCell(cellX, cellY, now) {
  for (const key of state.maze.keys) {
    if (!key.taken && key.x === cellX && key.y === cellY) {
      key.taken = true;
      playKeyChime(sound);
      const left = state.maze.keys.filter((k) => !k.taken).length;
      if (left === 0) {
        showToast("All keys found — the brass gate is open!", 2600);
        state.beaconShown = true;
        playGateClank(sound);
      } else {
        showToast("Star key found — " + left + " to go", 1800);
      }
    }
  }
  for (const flask of state.maze.flasks) {
    if (!flask.taken && flask.x === cellX && flask.y === cellY) {
      flask.taken = true;
      state.oil = Math.min(100, state.oil + 25);
      showToast("Oil flask +25", 1500);
      playKeyChime(sound);
    }
  }
  for (const thorn of state.maze.thorns) {
    if (!thorn.sprung && thorn.x === cellX && thorn.y === cellY) {
      thorn.sprung = true;
      state.oil = Math.max(0, state.oil - 8);
      showToast("Thorn toll! Oil -8", 1800);
      playThornBuzz(sound);
    }
  }
  if (cellX === state.maze.gate.x && cellY === state.maze.gate.y) {
    const left = state.maze.keys.filter((k) => !k.taken).length;
    if (left === 0) {
      finishLevel(now);
    } else if (now > gateShakeUntil) {
      gateShakeUntil = now + 1200;
      showToast("The gate is locked — " + left + " key" + (left > 1 ? "s" : "") + " left", 1800);
      playThornBuzz(sound);
    }
  }
}

function spawnConfetti() {
  state.confetti = [];
  const rng = makeRng(hashSeed("confetti" + state.level.num));
  for (let i = 0; i < 140; i++) {
    state.confetti.push({
      x: rng() * 936,
      y: rng() * 700 - 320,
      vx: (rng() - 0.5) * 40,
      vy: 40 + rng() * 90,
      size: 8 + rng() * 10,
      color: ["#f59e0b", "#14b8a6", "#ef4444", "#fef3c7", "#2b3a6b"][Math.floor(rng() * 5)],
      rot: rng() * Math.PI * 2,
      vr: (rng() - 0.5) * 6,
    });
  }
}

function finishLevel(now) {
  const mapPct = minimapCompletion(state.visited, state.maze);
  const stars = starsForResult(state.level, state.elapsed, state.player.steps, state.oil, mapPct);
  const result = {
    level: state.level,
    seconds: state.elapsed,
    steps: state.player.steps,
    oilLeft: state.oil,
    mapPct,
    stars,
  };
  state.lastResult = result;
  state.gateOpened = true;
  progress.stars[state.level.num] = Math.max(progress.stars[state.level.num] || 0, stars);
  progress.best[state.level.num] = { time: state.elapsed, steps: state.player.steps };
  progress.unlocked = Math.max(progress.unlocked, Math.min(12, state.level.num + 1));
  saveProgress(progress);
  spawnConfetti();
  playWinFanfare(sound);
  fillResults(els, result);
  state.screen = "results";
  showScreen(els, "results");
  void now;
}

function loseLevel(reason) {
  playLoseTone(sound);
  fillGameOver(els, state.level, reason);
  state.screen = "over";
  showScreen(els, "over");
}

function startLevel(num) {
  state = makeState(num);
  state.screen = "play";
  showScreen(els, "play");
  els.hint.classList.remove("hidden");
  if (num > 1) setTimeout(() => els.hint.classList.add("hidden"), 9000);
  updateHud(els, { ...state, sound });
}

function openAtlas() {
  buildAtlas(els, progress, (n) => startLevel(n));
  state.screen = "title";
  showScreen(els, "title");
}

const keysDown = new Set();
const mouse = { x: 0.5, y: 0.5 };

function readInput() {
  let x = 0;
  let y = 0;
  if (keysDown.has("arrowleft") || keysDown.has("a")) x -= 1;
  if (keysDown.has("arrowright") || keysDown.has("d")) x += 1;
  if (keysDown.has("arrowup") || keysDown.has("w")) y -= 1;
  if (keysDown.has("arrowdown") || keysDown.has("s")) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, sprint: keysDown.has("shift") };
}

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  ensureAudio(sound);
  if (k === "m") {
    setMuted(sound, !sound.muted);
    updateHud(els, { ...state, sound });
    return;
  }
  if (k === "p" || k === "escape") {
    if (state.screen === "play") {
      state.screen = "pause";
      showScreen(els, "pause");
    } else if (state.screen === "pause") {
      state.screen = "play";
      showScreen(els, "play");
    }
    return;
  }
  if (k === "r") {
    if (state.screen === "play" || state.screen === "pause" || state.screen === "over") startLevel(state.level.num);
    return;
  }
  if (k === "enter") {
    if (state.screen === "results") {
      if (state.level.num < 12) startLevel(state.level.num + 1);
      else openAtlas();
    } else if (state.screen === "over") {
      startLevel(state.level.num);
    } else if (state.screen === "title") {
      startLevel(Math.min(progress.unlocked, 12));
    }
    return;
  }
  if (k === "q") {
    if (state.screen === "play") {
      const ok = dropChalkMark(state.tools, state.maze, state.player.cellX, state.player.cellY, state.player.x, state.player.y);
      if (!ok) showToast("Out of chalk — find a chalk pickup", 1400);
    }
    return;
  }
  if (k === " " || k === "e") {
    if (state.screen === "play") {
      const path = fireCompassPulse(state.tools, state.maze, state.player, performance.now());
      if (path) {
        state.oil = Math.max(0, state.oil - 4);
        playPulseHum(sound);
      } else {
        showToast("No pulse charges left", 1400);
      }
    }
    return;
  }
  keysDown.add(k);
});

window.addEventListener("keyup", (e) => {
  keysDown.delete(e.key.toLowerCase());
});

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) / rect.width;
  mouse.y = (e.clientY - rect.top) / rect.height;
});

canvas.addEventListener("click", (e) => {
  if (state.screen !== "play") return;
  ensureAudio(sound);
  const rect = canvas.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
  const layout = mazeLayout(state.maze);
  const cellX = Math.floor((px - layout.originX) / layout.cell);
  const cellY = Math.floor((py - layout.originY) / layout.cell);
  const ok = dropChalkMark(state.tools, state.maze, cellX, cellY, state.player.x, state.player.y);
  if (!ok) showToast("Chalk only reaches 3 cells away", 1400);
});

function bindButton(id, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", () => {
    ensureAudio(sound);
    fn();
  });
}

bindButton("btn-pause", () => {
  if (state.screen === "play") {
    state.screen = "pause";
    showScreen(els, "pause");
  }
});
bindButton("btn-restart", () => startLevel(state.level.num));
bindButton("btn-mute", () => {
  setMuted(sound, !sound.muted);
  updateHud(els, { ...state, sound });
});
bindButton("btn-atlas", () => openAtlas());
bindButton("btn-resume", () => {
  state.screen = "play";
  showScreen(els, "play");
});
bindButton("btn-quit", () => openAtlas());
bindButton("btn-pause-restart", () => startLevel(state.level.num));
bindButton("btn-next", () => {
  if (state.level.num < 12) startLevel(state.level.num + 1);
  else openAtlas();
});
bindButton("btn-replay", () => startLevel(state.level.num));
bindButton("btn-results-atlas", () => openAtlas());
bindButton("btn-retry", () => startLevel(state.level.num));
bindButton("btn-over-atlas", () => openAtlas());
bindButton("btn-title-play", () => startLevel(Math.min(progress.unlocked, 12)));

function render(now) {
  const layout = mazeLayout(state.maze);
  const palette = chapterPalette(state.level);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1a1430";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawFloor(ctx, state.maze, layout.cell, layout.originX, layout.originY, palette, state.visited);
  drawPickups(ctx, state.maze, layout.cell, layout.originX, layout.originY, now);
  drawChalkMarks(ctx, state.tools.marks, layout.cell, layout.originX, layout.originY);
  if (pulseActive(state.tools, now)) {
    drawPulsePath(ctx, state.tools.pulsePath, layout.cell, layout.originX, layout.originY, now, state.tools.pulseUntil);
  }
  drawMazeWalls(ctx, state.maze, layout.cell, layout.originX, layout.originY, palette, now);
  if (state.beaconShown && state.screen === "play") {
    drawBeaconPulse(ctx, state.maze.gate, layout.cell, layout.originX, layout.originY, now);
  }
  drawGateLocked(ctx, state.maze, layout.cell, layout.originX, layout.originY, state.maze.keys.filter((k) => !k.taken).length, now);
  drawFootprints(ctx, state.prints, layout.cell, layout.originX, layout.originY);
  drawPlayer(ctx, state.player, layout.cell, layout.originX, layout.originY, now);
  drawLanternGlow(ctx, state.player, layout.cell, layout.originX, layout.originY, state.level.radius, mouse, canvas.width, canvas.height);
  drawLowOilVignette(ctx, state.oil, canvas.width, canvas.height, now);
  for (const piece of state.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rot);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  markSeenKeys();
  drawMinimap(mapCanvas, state.maze, state.visited, state.player, state.tools.marks, pulseActive(state.tools, now) ? state.tools.pulsePath : null, state.seenKeys);
}

let lastTime = performance.now();
let stepSoundCooldown = 0;
let skipRender = false;

function tick(now, rawDt) {
  const dt = rawDt * state.timeScale;
  if (params.get("selftest") === "all" && state.screen === "results") {
    if (state.level.num >= 12) {
      document.title = "SELFTEST PASS 12/12";
      els.selftest.textContent = "SELFTEST PASS 12/12 levels complete";
    } else {
      startLevel(state.level.num + 1);
      autopilotRoute = null;
    }
  }
  if (state.screen === "play") {
    const input = autopilotInput(now) || readInput();
    const result = updatePlayer(state.player, state.maze, input, dt, now);
    state.elapsed += dt;
    state.oil -= (result.sprinting ? 0.85 : 0.32) * dt;
    if (result.moving && now > stepSoundCooldown) {
      playStepSound(sound);
      stepSoundCooldown = now + 240;
    }
    if (result.entered) {
      state.visited.add(result.entered.x + "," + result.entered.y);
      state.prints.push({ x: state.player.x, y: state.player.y, life: 1 });
      if (state.prints.length > 60) state.prints.shift();
      collectAtCell(result.entered.x, result.entered.y, now);
    }
    for (const p of state.prints) p.life -= dt * 0.12;
    state.prints = state.prints.filter((p) => p.life > 0);
    if (state.oil <= 0) {
      state.oil = 0;
      loseLevel("oil");
    }
  }
  for (const piece of state.confetti) {
    piece.x += piece.vx * rawDt;
    piece.y += piece.vy * rawDt;
    piece.rot += piece.vr * rawDt;
  }
  state.confetti = state.confetti.filter((p) => p.y < 720);
  if (state.screen === "results" && state.confetti.length < 40) spawnConfetti();
  hideToastIfDue(now);
  if (skipRender) return;
  if (state.screen === "play" || state.screen === "pause") updateHud(els, { ...state, sound });
  render(now);
}

function frame(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  tick(now, rawDt);
  requestAnimationFrame(frame);
}

function runSelfTestSync() {
  skipRender = true;
  const mode = params.get("selftest");
  let simNow = 0;
  for (let guard = 0; guard < 600000; guard++) {
    simNow += 1000 / 60;
    tick(simNow, 1 / 60);
    if (document.title.indexOf("SELFTEST PASS") === 0) {
      skipRender = false;
      render(simNow);
      return;
    }
    if (mode === "oil" && state.screen === "over") {
      document.title = "SELFTEST OIL PASS";
      els.selftest.textContent = "SELFTEST OIL PASS lantern died and retry screen showed";
      skipRender = false;
      render(simNow);
      return;
    }
    if (state.screen === "over") {
      document.title = "SELFTEST FAIL level " + state.level.num;
      els.selftest.textContent = "SELFTEST FAIL level " + state.level.num;
      skipRender = false;
      render(simNow);
      return;
    }
  }
  document.title = "SELFTEST FAIL timeout";
  els.selftest.textContent = "SELFTEST FAIL timeout";
  skipRender = false;
}

function seedVisitedWalk(targetCount) {
  const rng = makeRng(hashSeed("walk" + state.level.num));
  let cx = state.maze.start.x;
  let cy = state.maze.start.y;
  let guard = 0;
  while (state.visited.size < targetCount && guard < 4000) {
    guard++;
    const dirs = [
      { dx: 0, dy: -1 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
    ];
    const dir = dirs[Math.floor(rng() * dirs.length)];
    const nx = cx + dir.dx;
    const ny = cy + dir.dy;
    if (nx < 0 || ny < 0 || nx >= state.maze.cols || ny >= state.maze.rows) continue;
    const from = { x: cx, y: cy };
    const path = bfsPath(state.maze, from.x, from.y, nx, ny);
    if (path.length !== 2) continue;
    cx = nx;
    cy = ny;
    state.visited.add(cx + "," + cy);
  }
  state.player.x = cx + 0.5;
  state.player.y = cy + 0.5;
  state.player.cellX = cx;
  state.player.cellY = cy;
}

function applyShot(shot) {
  if (shot === "title") {
    openAtlas();
    return;
  }
  if (shot === "finish") {
    state = makeState(6);
    state.elapsed = 148;
    state.player.steps = 132;
    state.oil = 58;
    state.visited = new Set();
    for (let y = 0; y < state.maze.rows; y++) {
      for (let x = 0; x < state.maze.cols; x++) {
        if ((x * 7 + y * 3) % 5 !== 0) state.visited.add(x + "," + y);
      }
    }
    state.maze.keys.forEach((k) => {
      k.taken = true;
    });
    state.gateOpened = true;
    spawnConfetti();
    const result = {
      level: state.level,
      seconds: 148,
      steps: 132,
      oilLeft: 58,
      mapPct: 78,
      stars: 3,
    };
    state.lastResult = result;
    fillResults(els, result);
    state.screen = "results";
    showScreen(els, "results");
    return;
  }
  if (shot === "tools") {
    state = makeState(6);
    state.oil = 18;
    state.elapsed = 203;
    state.player.steps = 164;
    seedVisitedWalk(Math.floor(state.maze.cols * state.maze.rows * 0.45));
    state.tools.chalk = 4;
    state.tools.marks.push({ x: state.player.cellX, y: state.player.cellY });
    state.tools.marks.push({ x: state.player.cellX + 1, y: state.player.cellY });
    fireCompassPulse(state.tools, state.maze, state.player, performance.now());
    state.tools.pulseUntil = performance.now() + 60000;
    showScreen(els, "play");
    return;
  }
  if (shot === "cover") {
    state = makeState(6);
    state.oil = 62;
    state.elapsed = 96;
    state.player.steps = 87;
    seedVisitedWalk(Math.floor(state.maze.cols * state.maze.rows * 0.52));
    state.maze.keys[0].taken = true;
    state.tools.chalk = 5;
    showScreen(els, "play");
    return;
  }
}

let autopilotRoute = null;
let autopilotLevel = 0;

function autopilotInput(now) {
  if (!params.has("selftest")) return null;
  const mode = params.get("selftest");
  if (mode === "oil") {
    if (state.oil > 1) state.oil = 0.4;
    return { x: 0, y: 0, sprint: false };
  }
  if (state.screen === "results") {
    if (state.level.num >= 12) {
      document.title = "SELFTEST PASS 12/12";
      els.selftest.textContent = "SELFTEST PASS 12/12 levels complete";
      return null;
    }
    startLevel(state.level.num + 1);
    autopilotRoute = null;
    return null;
  }
  if (state.screen !== "play") return null;
  state.timeScale = 3;
  if (!autopilotRoute || autopilotRoute.length === 0) {
    const remaining = state.maze.keys.filter((k) => !k.taken);
    let target = null;
    if (remaining.length > 0) {
      let best = Infinity;
      for (const key of remaining) {
        const path = bfsPath(state.maze, state.player.cellX, state.player.cellY, key.x, key.y);
        if (path.length > 0 && path.length < best) {
          best = path.length;
          target = path;
        }
      }
    } else {
      target = bfsPath(state.maze, state.player.cellX, state.player.cellY, state.maze.gate.x, state.maze.gate.y);
    }
    autopilotRoute = target ? target.slice(1) : [];
  }
  if (!autopilotRoute || autopilotRoute.length === 0) return { x: 0, y: 0, sprint: false };
  const next = autopilotRoute[0];
  const tx = next.x + 0.5;
  const ty = next.y + 0.5;
  const dx = tx - state.player.x;
  const dy = ty - state.player.y;
  if (Math.hypot(dx, dy) < 0.18) {
    autopilotRoute.shift();
    return { x: 0, y: 0, sprint: false };
  }
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len, sprint: false };
}

window.addEventListener("error", (e) => {
  document.title = "ERROR: " + e.message;
  els.selftest.textContent = "ERROR: " + e.message;
});

const shot = params.get("shot");
if (shot) {
  applyShot(shot);
} else if (params.has("selftest")) {
  startLevel(1);
  runSelfTestSync();
} else {
  openAtlas();
}
updateHud(els, { ...state, sound });
requestAnimationFrame(frame);
