export const CHAPTERS = [
  { name: "Hedgerow Pages", ink: "#2e5d43", wall: "#223f2e", floor: "#f2e7c9", floorAlt: "#eadfba" },
  { name: "Brasswood Pages", ink: "#7a5a2e", wall: "#4c3a1e", floor: "#f0e2bd", floorAlt: "#e6d5a8" },
  { name: "Midnight Pages", ink: "#2b3a6b", wall: "#1d2748", floor: "#e8e4d2", floorAlt: "#ddd8c2" },
];

export const LEVELS = [
  { num: 1, name: "First Page", chapter: 0, cols: 9, rows: 7, keys: 1, oil: 100, par: 75, parSteps: 60, loops: 0, thorns: 0, flasks: 2, turnstiles: 0, radius: 3.4 },
  { num: 2, name: "Chalk Lesson", chapter: 0, cols: 10, rows: 8, keys: 1, oil: 100, par: 90, parSteps: 75, loops: 1, thorns: 0, flasks: 2, turnstiles: 0, radius: 3.3 },
  { num: 3, name: "Compass Lesson", chapter: 0, cols: 11, rows: 8, keys: 1, oil: 100, par: 100, parSteps: 85, loops: 2, thorns: 0, flasks: 2, turnstiles: 0, radius: 3.2 },
  { num: 4, name: "Thorn Hedge", chapter: 0, cols: 12, rows: 9, keys: 1, oil: 100, par: 115, parSteps: 95, loops: 2, thorns: 3, flasks: 3, turnstiles: 0, radius: 3.1 },
  { num: 5, name: "Brass Gate", chapter: 1, cols: 13, rows: 9, keys: 2, oil: 100, par: 140, parSteps: 120, loops: 3, thorns: 3, flasks: 3, turnstiles: 0, radius: 3.0 },
  { num: 6, name: "Turning Walls", chapter: 1, cols: 14, rows: 10, keys: 2, oil: 100, par: 160, parSteps: 140, loops: 4, thorns: 4, flasks: 3, turnstiles: 2, radius: 2.9 },
  { num: 7, name: "Two Keys Deep", chapter: 1, cols: 15, rows: 10, keys: 2, oil: 100, par: 180, parSteps: 155, loops: 5, thorns: 4, flasks: 4, turnstiles: 3, radius: 2.8 },
  { num: 8, name: "Brasswood End", chapter: 1, cols: 16, rows: 11, keys: 2, oil: 100, par: 200, parSteps: 175, loops: 6, thorns: 5, flasks: 4, turnstiles: 3, radius: 2.7 },
  { num: 9, name: "Midnight Ink", chapter: 2, cols: 17, rows: 11, keys: 3, oil: 100, par: 230, parSteps: 200, loops: 7, thorns: 5, flasks: 4, turnstiles: 4, radius: 2.5 },
  { num: 10, name: "Starless Rooms", chapter: 2, cols: 18, rows: 12, keys: 3, oil: 100, par: 250, parSteps: 220, loops: 8, thorns: 6, flasks: 5, turnstiles: 4, radius: 2.4 },
  { num: 11, name: "The Long Chart", chapter: 2, cols: 19, rows: 12, keys: 3, oil: 100, par: 280, parSteps: 240, loops: 9, thorns: 6, flasks: 5, turnstiles: 5, radius: 2.3 },
  { num: 12, name: "Grand Chart", chapter: 2, cols: 20, rows: 13, keys: 3, oil: 100, par: 320, parSteps: 270, loops: 10, thorns: 7, flasks: 6, turnstiles: 5, radius: 2.2 },
];

export function levelSeed(levelNum) {
  return 1200 + levelNum * 7919;
}

export function chapterPalette(level) {
  return CHAPTERS[level.chapter];
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem("lantern-cartographer-progress");
    if (!raw) return { unlocked: 1, stars: {}, best: {} };
    const parsed = JSON.parse(raw);
    return { unlocked: parsed.unlocked || 1, stars: parsed.stars || {}, best: parsed.best || {} };
  } catch {
    return { unlocked: 1, stars: {}, best: {} };
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem("lantern-cartographer-progress", JSON.stringify(progress));
  } catch {
    return;
  }
}

export function starsForResult(level, seconds, steps, oilLeft, mapPct) {
  let stars = 0;
  if (seconds <= level.par) stars++;
  if (steps <= level.parSteps) stars++;
  if (oilLeft >= 25 || mapPct >= 60) stars++;
  return Math.max(1, stars);
}
