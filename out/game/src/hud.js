export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

export function starString(stars) {
  let out = "";
  for (let i = 0; i < 3; i++) out += i < stars ? "★" : "☆";
  return out;
}

export function updateHud(els, state) {
  els.levelLabel.textContent = "Page " + state.level.num + " · " + state.level.name;
  els.timer.textContent = formatTime(state.elapsed);
  els.steps.textContent = String(state.player.steps);
  els.oilFill.style.width = Math.max(0, Math.min(100, state.oil)) + "%";
  els.oilFill.classList.toggle("low", state.oil < 30);
  els.oilText.textContent = Math.round(state.oil) + "%";
  const taken = state.maze.keys.filter((k) => k.taken).length;
  els.keys.textContent = "★ ".repeat(taken) + "☆ ".repeat(state.maze.keys.length - taken);
  els.keysLabel.textContent = taken + "/" + state.maze.keys.length + " keys";
  els.chalk.textContent = "Chalk " + state.tools.chalk;
  els.pulse.textContent = "Pulse " + state.tools.pulseCharges;
  els.muteBtn.textContent = state.sound.muted ? "🔇 Sound off" : "🔊 Sound on";
}

export function buildAtlas(els, progress, onPick) {
  els.atlasGrid.innerHTML = "";
  const chapters = ["Hedgerow Pages", "Brasswood Pages", "Midnight Pages"];
  chapters.forEach((chapterName, chapterIndex) => {
    const head = document.createElement("div");
    head.className = "chapter-head";
    head.textContent = "Chapter " + (chapterIndex + 1) + " — " + chapterName;
    els.atlasGrid.appendChild(head);
    for (let n = 1; n <= 12; n++) {
      if (Math.floor((n - 1) / 4) !== chapterIndex) continue;
      const locked = n > progress.unlocked;
      const card = document.createElement("button");
      card.className = "atlas-card" + (locked ? " locked" : "");
      card.disabled = locked;
      const stars = progress.stars[n] || 0;
      card.innerHTML =
        '<span class="card-num">Page ' + n + '</span>' +
        '<span class="card-name">' + levelName(n) + "</span>" +
        '<span class="card-stars">' + starString(stars) + "</span>" +
        (locked ? '<span class="card-lock">Locked</span>' : "");
      card.addEventListener("click", () => onPick(n));
      els.atlasGrid.appendChild(card);
    }
  });
}

function levelName(n) {
  const names = ["First Page", "Chalk Lesson", "Compass Lesson", "Thorn Hedge", "Brass Gate", "Turning Walls", "Two Keys Deep", "Brasswood End", "Midnight Ink", "Starless Rooms", "The Long Chart", "Grand Chart"];
  return names[n - 1];
}

export function showScreen(els, name) {
  const screens = [els.titleScreen, els.pauseScreen, els.resultsScreen, els.overScreen];
  for (const screen of screens) screen.classList.add("hidden");
  if (name === "title") els.titleScreen.classList.remove("hidden");
  if (name === "pause") els.pauseScreen.classList.remove("hidden");
  if (name === "results") els.resultsScreen.classList.remove("hidden");
  if (name === "over") els.overScreen.classList.remove("hidden");
  els.hud.classList.toggle("dimmed", name !== "play");
}

export function fillResults(els, result) {
  els.resultTitle.textContent = result.level.num === 12 ? "The Grand Chart is complete!" : "Page complete!";
  els.resultStars.textContent = starString(result.stars);
  els.resultTime.textContent = formatTime(result.seconds);
  els.resultSteps.textContent = String(result.steps);
  els.resultOil.textContent = Math.round(result.oilLeft) + "%";
  els.resultMap.textContent = result.mapPct + "%";
  els.resultPar.textContent = "Par " + formatTime(result.level.par) + " · " + result.level.parSteps + " steps";
}

export function fillGameOver(els, level, reason) {
  els.overTitle.textContent = reason === "oil" ? "The lantern went out" : "Page unfinished";
  els.overText.textContent =
    reason === "oil"
      ? "Your oil ran dry on page " + level.num + ". The ink fades — try the page again."
      : "Page " + level.num + " was left unfinished.";
}
