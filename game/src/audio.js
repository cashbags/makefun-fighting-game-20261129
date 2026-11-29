// audio.js — every sound in WOK CLASH is synthesized with WebAudio:
// oscillators and filtered noise, no audio files, no network, ever.
// The context is created lazily on the first user gesture (browsers
// refuse sound before one); in staged screenshots there is no gesture,
// so every call guards on the context existing and simply does nothing.
//
// Recipes, all short on purpose (a fighting game talks in thuds):
//   hit    — a low sine thump plus a noise burst, louder for heavy hits.
//   block  — a short metallic square blip, the wok parrying a blow.
//   whoosh — band-passed noise sweeping up, a swing that missed.
//   special— a rising sawtooth with a noise tail, the meter move.
//   ko     — a low gong: two detuned sines decaying slowly.
//   bell   — the round bell, a bright triangle ping.
//   select — a tiny menu blip.

let ctx = null;
let master = null;

export function initAudio() {
  try {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function noiseBuffer(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function burst(filterType, freq, seconds, gainValue) {
  if (!ctx) return;
  try {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(seconds);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainValue, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start();
    src.stop(ctx.currentTime + seconds);
  } catch {
    // Sound never blocks the game.
  }
}

function tone(type, from, to, seconds, gainValue) {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, ctx.currentTime);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + seconds);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainValue, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(g);
    g.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound never blocks the game.
  }
}

// strength: 0 = light jab, 1 = heavy slam, 2 = special finisher.
export function sfxHit(strength) {
  tone('sine', 160 - strength * 30, 55, 0.14 + strength * 0.05, 0.7 + strength * 0.2);
  burst('lowpass', 900 + strength * 500, 0.08 + strength * 0.04, 0.5);
}

export function sfxBlock() {
  tone('square', 740, 620, 0.06, 0.25);
  burst('highpass', 2400, 0.05, 0.2);
}

export function sfxWhoosh() {
  burst('bandpass', 1200, 0.12, 0.3);
}

export function sfxSpecial() {
  tone('sawtooth', 220, 880, 0.3, 0.3);
  burst('bandpass', 1800, 0.3, 0.35);
}

export function sfxKO() {
  tone('sine', 98, 49, 0.9, 0.8);
  tone('sine', 147, 73, 0.7, 0.4);
}

export function sfxBell() {
  tone('triangle', 1180, 1180, 0.4, 0.4);
  tone('triangle', 1760, 1760, 0.3, 0.2);
}

export function sfxSelect() {
  tone('triangle', 660, 990, 0.08, 0.3);
}
