/** Sound. Every effect is shaped by hand: soft attacks, filtered noise, a little room reverb.
 *  Nothing here is a bare oscillator beep. Music is a slow generative pad with a few bell notes.
 */

let ctx = null;
let master;
let sfxBus;
let musicBus;
let verb;
let vol = { sfx: 0.8, music: 0.45 };
let musicOn = false;
let musicTimer = null;

function init() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(comp).connect(ctx.destination);
  sfxBus = ctx.createGain();
  musicBus = ctx.createGain();
  sfxBus.connect(master);
  musicBus.connect(master);
  verb = ctx.createConvolver();
  verb.buffer = impulse(1.6, 2.4);
  const verbGain = ctx.createGain();
  verbGain.gain.value = 0.32;
  verb.connect(verbGain).connect(master);
  applyVolume();
  return ctx;
}

function impulse(seconds, decay) {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch += 1) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
  }
  return buf;
}

function applyVolume() {
  if (!ctx) return;
  sfxBus.gain.value = vol.sfx * vol.sfx;
  musicBus.gain.value = vol.music * vol.music * 0.5;
}

export function setVolume(next) {
  vol = { ...vol, ...next };
  applyVolume();
  if (vol.music > 0 && musicOn === false && ctx) startMusic();
  if (vol.music === 0) stopMusic();
}

export function suspendAudio() {
  if (ctx && ctx.state === "running") ctx.suspend();
}

export function resumeAudio() {
  if (ctx && ctx.state === "suspended") ctx.resume();
}

export function unlockAudio() {
  init();
  if (vol.music > 0) startMusic();
}

const rnd = (a, b) => a + Math.random() * (b - a);

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

function out(node, wet = 0) {
  node.connect(sfxBus);
  if (wet > 0) {
    const s = ctx.createGain();
    s.gain.value = wet;
    node.connect(s).connect(verb);
  }
}

function osc(type, freq, t, dur, peak, { wet = 0.2, to = null, a = 0.005, detune = 0 } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.detune.value = detune;
  env(g, t, a, peak, dur);
  o.connect(g);
  out(g, wet);
  o.start(t);
  o.stop(t + a + dur + 0.05);
}

let noiseBuf = null;
function noise(t, dur, peak, { type = "bandpass", freq = 2000, q = 0.8, to = null, wet = 0.1, a = 0.003 } = {}) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.playbackRate.value = rnd(0.9, 1.1);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  f.Q.value = q;
  const g = ctx.createGain();
  env(g, t, a, peak, dur);
  src.connect(f).connect(g);
  out(g, wet);
  src.start(t, Math.random() * 0.5);
  src.stop(t + a + dur + 0.05);
}

/** A struck metal partial set: a coin landing, a clasp, a bell. */
function ping(t, f, peak, dur, partials = [1, 2.76, 5.4, 8.93], wet = 0.35) {
  partials.forEach((m, i) => osc("sine", f * m, t, dur / (1 + i * 0.7), peak / (1 + i * 1.4), { wet, a: 0.002 }));
}

function play(fn) {
  if (!init() || vol.sfx <= 0) return;
  fn(ctx.currentTime + 0.005);
}

export const sfx = {
  tap() {
    play((t) => {
      osc("sine", 760, t, 0.05, 0.05, { wet: 0.05, to: 620 });
      noise(t, 0.02, 0.02, { type: "highpass", freq: 3000, wet: 0 });
    });
  },
  flick() {
    play((t) => {
      noise(t, 0.025, 0.09, { type: "highpass", freq: 3500, wet: 0 });
      noise(t + 0.02, 0.32, 0.025, { freq: 2200, to: 5200, q: 3, wet: 0.05 });
    });
  },
  land(face) {
    play((t) => {
      const f = (face === "H" ? 1480 : 1240) * rnd(0.98, 1.02);
      noise(t, 0.015, 0.06, { type: "highpass", freq: 4000, wet: 0 });
      ping(t, f, 0.06, 0.42);
      ping(t + 0.06, f * 1.003, 0.025, 0.2);
    });
  },
  slot() {
    play((t) => osc("triangle", rnd(900, 980), t, 0.06, 0.03, { wet: 0.1, to: 700 }));
  },
  ready() {
    play((t) => {
      osc("sine", 880, t, 0.18, 0.025, { wet: 0.4 });
      osc("sine", 1320, t + 0.06, 0.22, 0.02, { wet: 0.4 });
    });
  },
  whoosh() {
    play((t) => noise(t, 0.22, 0.07, { type: "bandpass", freq: 500, to: 2600, q: 1.2, wet: 0.08, a: 0.04 }));
  },
  hit(big = false) {
    play((t) => {
      osc("sine", big ? 140 : 170, t, big ? 0.32 : 0.2, big ? 0.32 : 0.22, { to: 42, wet: 0.08 });
      noise(t, big ? 0.14 : 0.08, big ? 0.22 : 0.14, { type: "lowpass", freq: 1600, to: 300, wet: 0.12 });
      if (big) noise(t + 0.01, 0.25, 0.05, { type: "bandpass", freq: 900, q: 0.6, wet: 0.3 });
    });
  },
  block() {
    play((t) => {
      ping(t, 620 * rnd(0.97, 1.03), 0.05, 0.25, [1, 2.4, 3.9], 0.25);
      noise(t, 0.05, 0.08, { type: "highpass", freq: 2500, wet: 0.05 });
    });
  },
  armor() {
    play((t) => {
      ping(t, 520, 0.04, 0.3, [1, 1.5, 2.8], 0.3);
      noise(t, 0.12, 0.03, { type: "bandpass", freq: 3000, q: 2, wet: 0.2, a: 0.02 });
    });
  },
  heal() {
    play((t) => {
      [660, 830, 990].forEach((f, i) => osc("sine", f, t + i * 0.06, 0.4, 0.03, { wet: 0.6, a: 0.02 }));
    });
  },
  burn() {
    play((t) => {
      for (let i = 0; i < 6; i += 1) noise(t + i * rnd(0.02, 0.05), 0.03, rnd(0.02, 0.05), { type: "highpass", freq: rnd(2000, 5000), wet: 0.05 });
      noise(t, 0.3, 0.03, { type: "lowpass", freq: 600, wet: 0.1, a: 0.05 });
    });
  },
  poison() {
    play((t) => {
      for (let i = 0; i < 3; i += 1) osc("sine", rnd(300, 420), t + i * 0.07, 0.07, 0.035, { to: rnd(700, 900), wet: 0.2 });
    });
  },
  bleed() {
    play((t) => {
      noise(t, 0.12, 0.08, { type: "lowpass", freq: 700, to: 200, wet: 0.1 });
      osc("sine", 220, t, 0.1, 0.05, { to: 90, wet: 0.05 });
    });
  },
  thorns() {
    play((t) => {
      noise(t, 0.05, 0.06, { type: "highpass", freq: 5000, wet: 0.1 });
      osc("triangle", 1900, t, 0.06, 0.02, { to: 1200, wet: 0.2 });
    });
  },
  gold(n = 1) {
    play((t) => {
      for (let i = 0; i < Math.min(5, n); i += 1) ping(t + i * 0.05, rnd(2300, 2900), 0.018, 0.18, [1, 2.7], 0.3);
    });
  },
  growl() {
    play((t) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(70, t);
      o.frequency.linearRampToValueAtTime(55, t + 0.35);
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 420;
      const g = ctx.createGain();
      env(g, t, 0.06, 0.07, 0.32);
      o.connect(f).connect(g);
      out(g, 0.15);
      o.start(t);
      o.stop(t + 0.5);
    });
  },
  seal() {
    play((t) => {
      ping(t, 300, 0.06, 0.5, [1, 1.33, 2.1], 0.4);
      noise(t, 0.1, 0.05, { type: "lowpass", freq: 900, wet: 0.2 });
    });
  },
  relic() {
    play((t) => {
      [784, 988, 1175, 1568].forEach((f, i) => osc("sine", f, t + i * 0.07, 0.6, 0.03, { wet: 0.7, a: 0.01 }));
    });
  },
  death() {
    play((t) => {
      noise(t, 0.5, 0.08, { type: "lowpass", freq: 1200, to: 120, wet: 0.3, a: 0.02 });
      osc("sine", 220, t, 0.5, 0.08, { to: 50, wet: 0.2 });
      for (let i = 0; i < 6; i += 1) ping(t + 0.25 + i * 0.06, rnd(1800, 2800), 0.02, 0.2, [1, 2.7], 0.3);
    });
  },
  win() {
    play((t) => {
      [523, 659, 784, 1047].forEach((f, i) => {
        osc("triangle", f, t + i * 0.11, 0.5, 0.05, { wet: 0.5, a: 0.01 });
        osc("sine", f * 2, t + i * 0.11, 0.3, 0.012, { wet: 0.5 });
      });
    });
  },
  lose() {
    play((t) => {
      [392, 311, 262, 196].forEach((f, i) => osc("triangle", f, t + i * 0.16, 0.6, 0.045, { wet: 0.6, a: 0.02 }));
    });
  },
  /** Reads the engine's events and plays what happened. */
  events(events = []) {
    let hit = null;
    let causes = new Set();
    for (const ev of events) {
      if (ev.type === "damage") {
        if (ev.cause) causes.add(ev.cause);
        else if (ev.amount > 0) hit = hit === "big" || ev.big ? "big" : "small";
        else if (ev.blocked > 0 && !hit) hit = "block";
      }
      if (ev.type === "heal") causes.add("heal");
      if (ev.type === "armor") causes.add("armor");
      if (ev.type === "seal") causes.add("seal");
    }
    if (hit === "block") this.block();
    else if (hit) this.hit(hit === "big");
    if (causes.has("burn")) this.burn();
    if (causes.has("poison")) this.poison();
    if (causes.has("bleed")) this.bleed();
    if (causes.has("thorns")) this.thorns();
    if (causes.has("heal")) this.heal();
    if (causes.has("armor") && !hit) this.armor();
    if (causes.has("seal")) this.seal();
  },
};

// ---------- Music. Two scores share one bus: a calm pad for menus and the map, and a driving fight score.
// Switching cross-fades between them; only the score you hear is scheduled.

let mode = "calm";
let calmBus = null;
let fightBus = null;

function buses() {
  if (!calmBus) {
    calmBus = ctx.createGain();
    fightBus = ctx.createGain();
    calmBus.gain.value = mode === "calm" ? 1 : 0.0001;
    fightBus.gain.value = mode === "calm" ? 0.0001 : 1;
    calmBus.connect(musicBus);
    fightBus.connect(musicBus);
  }
}

// --- Calm: a slow pad over i-VI-III-VII, with bell notes from the scale.

const CHORDS = [
  [220, 261.6, 329.6],
  [174.6, 220, 261.6],
  [261.6, 329.6, 392],
  [196, 246.9, 293.7],
];
const BELLS = [440, 523.3, 587.3, 659.3, 784, 880];

function send(node, amount) {
  const g = ctx.createGain();
  g.gain.value = amount;
  node.connect(g).connect(verb);
}

function pad(t, freqs, dur) {
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(500, t);
  f.frequency.linearRampToValueAtTime(900, t + dur * 0.5);
  f.frequency.linearRampToValueAtTime(500, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.07, t + 1.6);
  g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
  f.connect(g);
  g.connect(calmBus);
  send(g, 0.5);
  for (const freq of freqs) {
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = freq / 2;
      o.detune.value = det;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.8);
    }
  }
}

function bell(t, freq) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.035, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.value = freq;
  o.connect(g);
  g.connect(calmBus);
  send(g, 0.8);
  o.start(t);
  o.stop(t + 2);
}

let calmStep = 0;
let calmTimer = null;
function calmTick() {
  if (!ctx || !musicOn || mode !== "calm") return;
  const t = ctx.currentTime + 0.1;
  const dur = 4.8;
  pad(t, CHORDS[calmStep % CHORDS.length], dur);
  for (let i = 0; i < 3; i += 1) if (Math.random() < 0.55) bell(t + 0.8 + i * rnd(0.9, 1.5), BELLS[Math.floor(Math.random() * BELLS.length)]);
  calmStep += 1;
  calmTimer = setTimeout(calmTick, dur * 1000);
}

// --- Fight: D minor with a phrygian edge. Kick and snare, a sixteenth-note bass, brass stabs,
// a staccato string arpeggio, taiko hits. The boss score is faster and heavier.

const D = 73.42; // D2
const semi = (n) => D * 2 ** (n / 12);
// Each bar: the bass root (semitones above D2) and a chord (semitones above D3).
const FIGHT_BARS = [
  { root: 0, chord: [12, 15, 19] },
  { root: 0, chord: [12, 15, 19] },
  { root: -2, chord: [10, 14, 17] },
  { root: -5, chord: [7, 11, 14] },
  { root: 0, chord: [12, 15, 19] },
  { root: 1, chord: [13, 17, 20] },
  { root: -2, chord: [10, 14, 17] },
  { root: -5, chord: [7, 11, 14] },
];
const KICK = [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0];
const SNARE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
const STAB = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0];
const BASS = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1];
const OCT = [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0];
const ARP = [0, 3, 7, 12, 7, 3, 0, 3, 7, 12, 15, 12, 7, 3, 7, 12];

let fightStep = 0;
let fightNext = 0;
let fightTimer = null;

let driveCurve = null;
function drive() {
  if (!driveCurve) {
    driveCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i += 1) driveCurve[i] = Math.tanh(((i / 1023) * 2 - 1) * 3.2);
  }
  const w = ctx.createWaveShaper();
  w.curve = driveCurve;
  return w;
}

function voice(type, freq, t, dur, peak, { cutoff = 1200, q = 1, out = fightBus, attack = 0.004, detune = 0, through = null } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.detune.value = detune;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(cutoff, t);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
  o.connect(f);
  if (through) f.connect(through).connect(g);
  else f.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + attack + dur + 0.05);
  return g;
}

function kick(t, peak = 0.5) {
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(155, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  o.connect(g).connect(fightBus);
  o.start(t);
  o.stop(t + 0.35);
}

function hiss(t, dur, peak, type, freq, q = 0.7, wet = 0) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(fightBus);
  if (wet) send(g, wet);
  src.start(t, Math.random());
  src.stop(t + dur + 0.02);
}

function snare(t, peak = 0.22) {
  hiss(t, 0.18, peak, "bandpass", 1900, 0.8, 0.25);
  voice("triangle", 190, t, 0.09, peak * 0.6, { cutoff: 2000 });
}

function hat(t, peak) {
  hiss(t, 0.04, peak, "highpass", 7500);
}

function taiko(t, peak = 0.45) {
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(58, t + 0.3);
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  o.connect(g).connect(fightBus);
  send(g, 0.35);
  o.start(t);
  o.stop(t + 0.65);
  hiss(t, 0.08, peak * 0.3, "lowpass", 900);
}

function stab(t, notes, boss) {
  for (const n of notes) {
    for (const det of [-9, 0, 9]) {
      const g = voice("sawtooth", semi(n + 12), t, boss ? 0.24 : 0.18, boss ? 0.055 : 0.07, { cutoff: boss ? 1700 : 1500, q: 2, detune: det, attack: 0.008 });
      send(g, 0.25);
    }
  }
}

function choir(t, notes, dur) {
  for (const n of notes) {
    for (const det of [-14, 14]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = semi(n + 12);
      o.detune.value = det;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 900;
      f.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.022, t + dur * 0.4);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(f).connect(g).connect(fightBus);
      send(g, 0.6);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }
}

function fightSixteenth(t, i, bar, boss) {
  const spec = FIGHT_BARS[bar % FIGHT_BARS.length];
  const sixteenth = 60 / (boss ? 144 : 132) / 4;
  if (KICK[i] || (boss && i === 14)) kick(t, boss ? 0.6 : 0.6);
  if (SNARE[i]) snare(t, 0.3);
  if (boss && i === 15 && bar % 2 === 1) snare(t, 0.12);
  hat(t, i % 4 === 2 ? 0.05 : i % 2 ? 0.018 : 0.03);
  if (BASS[i]) {
    const f = semi(spec.root + (OCT[i] ? 12 : 0));
    voice("sawtooth", f, t, sixteenth * 0.9, boss ? 0.09 : 0.32, { cutoff: boss ? 1000 : 950, q: 3, through: boss ? drive() : null });
    voice("sine", f, t, sixteenth * 0.9, boss ? 0.16 : 0.22, { cutoff: 400 });
  }
  if (STAB[i] && (bar % 2 === 1 || boss)) stab(t, spec.chord, boss);
  if (bar % 4 >= 2 || boss) {
    const n = spec.chord[0] + ARP[i];
    const g = voice("triangle", semi(n + 12), t, sixteenth * 0.6, 0.08, { cutoff: 3200 });
    send(g, 0.2);
  }
  if (i === 0 && bar % 2 === 0) taiko(t, boss ? 0.5 : 0.5);
  if (boss && i === 8 && bar % 4 === 3) taiko(t, 0.5);
  if (boss && i === 12 && bar % 4 === 3) taiko(t + sixteenth, 0.4);
  if (boss && i === 0 && bar % 2 === 0) choir(t, spec.chord, sixteenth * 32);
}

function fightTick() {
  if (!ctx || !musicOn || mode === "calm") return;
  const boss = mode === "boss";
  const sixteenth = 60 / (boss ? 144 : 132) / 4;
  while (fightNext < ctx.currentTime + 0.15) {
    fightSixteenth(fightNext, fightStep % 16, Math.floor(fightStep / 16), boss);
    fightNext += sixteenth;
    fightStep += 1;
  }
  fightTimer = setTimeout(fightTick, 30);
}

// --- Switching

function fade(bus, to, secs = 1.2) {
  const now = ctx.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
  bus.gain.exponentialRampToValueAtTime(Math.max(0.0001, to), now + secs);
}

/** calm, battle or boss. */
export function setMusic(next) {
  if (next === mode) return;
  const was = mode;
  mode = next;
  if (!ctx || !musicOn) return;
  buses();
  if (next === "calm") {
    fade(fightBus, 0.0001, 1.6);
    fade(calmBus, 1, 2);
    clearTimeout(fightTimer);
    clearTimeout(calmTimer);
    setTimeout(calmTick, 600);
  } else {
    fade(calmBus, 0.0001, 0.8);
    fade(fightBus, 1, was === "calm" ? 0.6 : 0.3);
    clearTimeout(calmTimer);
    clearTimeout(fightTimer);
    fightStep = 0;
    fightNext = ctx.currentTime + 0.12;
    fightTick();
  }
}

export function startMusic() {
  if (!init() || musicOn || vol.music <= 0) return;
  musicOn = true;
  buses();
  if (mode === "calm") calmTick();
  else {
    fightStep = 0;
    fightNext = ctx.currentTime + 0.1;
    fightTick();
  }
}

export function stopMusic() {
  musicOn = false;
  clearTimeout(calmTimer);
  clearTimeout(fightTimer);
}
