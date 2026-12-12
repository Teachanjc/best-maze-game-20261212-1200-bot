export function createSoundEngine() {
  const engine = {
    ctx: null,
    muted: false,
    stepCount: 0,
  };
  try {
    engine.muted = localStorage.getItem("lantern-cartographer-muted") === "1";
  } catch {
    engine.muted = false;
  }
  return engine;
}

export function ensureAudio(engine) {
  if (engine.ctx) {
    if (engine.ctx.state === "suspended") engine.ctx.resume();
    return;
  }
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    engine.ctx = new AudioCtx();
  } catch {
    engine.ctx = null;
  }
}

export function setMuted(engine, muted) {
  engine.muted = muted;
  try {
    localStorage.setItem("lantern-cartographer-muted", muted ? "1" : "0");
  } catch {
    return;
  }
}

function playTone(engine, freq, dur, type, gain, slideTo) {
  if (engine.muted || !engine.ctx) return;
  try {
    const now = engine.ctx.currentTime;
    const osc = engine.ctx.createOscillator();
    const amp = engine.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp);
    amp.connect(engine.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    return;
  }
}

export function playStepSound(engine) {
  engine.stepCount++;
  if (engine.stepCount % 2 !== 0) return;
  playTone(engine, 180 + (engine.stepCount % 3) * 12, 0.07, "sine", 0.05);
}

export function playKeyChime(engine) {
  playTone(engine, 880, 0.18, "sine", 0.12);
  setTimeout(() => playTone(engine, 1318, 0.22, "sine", 0.1), 90);
}

export function playGateClank(engine) {
  playTone(engine, 140, 0.3, "square", 0.1, 70);
  setTimeout(() => playTone(engine, 523, 0.4, "triangle", 0.1), 160);
}

export function playPulseHum(engine) {
  playTone(engine, 320, 0.5, "sine", 0.08, 640);
}

export function playThornBuzz(engine) {
  playTone(engine, 220, 0.25, "sawtooth", 0.09, 90);
}

export function playWinFanfare(engine) {
  const notes = [523, 659, 784, 1046];
  notes.forEach((n, i) => setTimeout(() => playTone(engine, n, 0.35, "triangle", 0.12), i * 130));
}

export function playLoseTone(engine) {
  playTone(engine, 330, 0.6, "sine", 0.1, 110);
}
