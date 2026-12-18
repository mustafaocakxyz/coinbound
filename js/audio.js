let ctx;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (!muted) context();
}

export function isMuted() {
  return muted;
}

function context() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function envGain(duration, peak = 0.08) {
  const audio = context();
  const gain = audio.createGain();
  gain.connect(audio.destination);
  const now = audio.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  return { audio, gain, now };
}

function tone(freq, duration, type, peak) {
  if (muted) return;
  const { audio, gain, now } = envGain(duration, peak);
  const osc = audio.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function noise(duration, peak) {
  if (muted) return;
  const { audio, gain, now } = envGain(duration, peak);
  const length = Math.floor(audio.sampleRate * duration);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  filter.Q.value = 0.7;
  src.connect(filter);
  filter.connect(gain);
  src.start(now);
}

export const sfx = {
  click() {
    tone(640, 0.07, "triangle", 0.03);
  },
  coin(face) {
    noise(0.09, 0.05);
    tone(face === "H" ? 880 : 520, 0.12, "sine", 0.05);
    tone(face === "H" ? 1320 : 780, 0.16, "triangle", 0.03);
  },
  hit(big) {
    tone(big ? 140 : 190, 0.14, "sawtooth", big ? 0.05 : 0.035);
    tone(90, 0.18, "sine", 0.04);
  },
  heal() {
    tone(520, 0.12, "sine", 0.04);
    tone(780, 0.16, "sine", 0.03);
  },
  guard() {
    tone(240, 0.12, "square", 0.025);
    tone(360, 0.14, "sine", 0.03);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => tone(f, 0.2, "triangle", 0.04), i * 90);
    });
  },
  lose() {
    tone(220, 0.25, "triangle", 0.04);
    setTimeout(() => tone(146, 0.35, "sine", 0.04), 120);
  },
  fromEvents(events = []) {
    if (muted || !events) return;
    let hit = false;
    let big = false;
    let healed = false;
    let guarded = false;
    for (const ev of events) {
      if (ev.type === "damage" && (ev.amount > 0 || ev.blocked > 0)) {
        hit = true;
        if (ev.big || ev.amount >= 15) big = true;
      }
      if (ev.type === "heal") healed = true;
      if (ev.type === "armor") guarded = true;
    }
    if (hit) this.hit(big);
    else if (healed) this.heal();
    else if (guarded) this.guard();
  },
};
