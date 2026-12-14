// audio.js — every sound is synthesized: water, cast whoosh, bite plip, reel clicks,
// the creak of a loaded rod, and the little coin chime when a catch is counted.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWaterBed();
}

function tone(freq, dur, type = "sine", gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain = 0.2, type = "bandpass", delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

function startWaterBed() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  castCharge: () => tone(220, 0.25, "sine", 0.05, 520),
  castThrow: () => noiseBurst(0.35, 1400, 0.16),
  splash: (big = false) => { noiseBurst(big ? 0.5 : 0.28, big ? 700 : 1100, big ? 0.3 : 0.18, "lowpass"); tone(big ? 180 : 260, 0.18, "sine", 0.1, 90); },
  nibble: () => tone(880, 0.07, "sine", 0.07, 660),
  bite: () => { tone(1320, 0.12, "triangle", 0.22, 990); tone(1760, 0.16, "triangle", 0.18, 1320, 0.07); },
  hookSet: () => { noiseBurst(0.15, 900, 0.2); tone(340, 0.14, "triangle", 0.16, 520); },
  reelClick: () => noiseBurst(0.03, 2600, 0.05, "highpass"),
  rodCreak: (tension) => tone(90 + tension * 160, 0.22, "sawtooth", 0.028 + tension * 0.05, 70 + tension * 120),
  lineSnap: () => { noiseBurst(0.12, 3200, 0.3, "highpass"); tone(1500, 0.3, "sine", 0.12, 300); },
  escape: () => tone(520, 0.4, "sine", 0.1, 240),
  coin: () => { tone(1568, 0.12, "triangle", 0.16); tone(2093, 0.22, "triangle", 0.16, null, 0.09); },
  buy: () => { tone(1047, 0.1, "triangle", 0.15); tone(1319, 0.1, "triangle", 0.15, null, 0.08); tone(1568, 0.2, "triangle", 0.15, null, 0.16); },
  denied: () => tone(196, 0.2, "square", 0.06, 147),
  quest: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, "triangle", 0.14, null, i * 0.1)),
  trophy: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, "triangle", 0.15, null, i * 0.11)),
};
