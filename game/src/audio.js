// Procedural WebAudio: thrust hum, scan ping, discovery chime, alarm. No audio files.
let ctx = null;
let muted = false;
let humNodes = null;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setMuted(m) {
  muted = m;
  if (!muted) ensureAudio();
  if (muted) stopHum();
  return muted;
}
export function isMuted() { return muted; }

function blip(freq, dur, type, gain, when = 0) {
  if (muted || !ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

export function playScan() {
  ensureAudio();
  blip(880, 0.35, 'sine', 0.12);
  blip(1320, 0.3, 'sine', 0.07, 0.09);
}

export function playDiscovery(rare) {
  ensureAudio();
  blip(523, 0.22, 'triangle', 0.14);
  blip(659, 0.22, 'triangle', 0.14, 0.1);
  blip(784, 0.34, 'triangle', 0.16, 0.2);
  if (rare) blip(1046, 0.5, 'sine', 0.12, 0.32);
}

export function playPickup() {
  ensureAudio();
  blip(660, 0.12, 'square', 0.05);
  blip(990, 0.14, 'square', 0.05, 0.06);
}

export function playAlarm() {
  ensureAudio();
  blip(220, 0.25, 'sawtooth', 0.09);
  blip(180, 0.3, 'sawtooth', 0.09, 0.14);
}

export function playDock() {
  ensureAudio();
  blip(392, 0.18, 'sine', 0.1);
  blip(523, 0.26, 'sine', 0.1, 0.12);
}

export function startHum() {
  if (muted || !ctx || humNodes) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.value = 52;
  g.gain.value = 0.045;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 320;
  o.connect(f); f.connect(g); g.connect(ctx.destination);
  o.start();
  humNodes = { o, g };
}

export function stopHum() {
  if (!humNodes) return;
  try { humNodes.o.stop(); } catch { /* already stopped */ }
  humNodes = null;
}
