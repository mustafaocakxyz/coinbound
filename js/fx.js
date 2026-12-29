/** Motion: lunges, hits, floating numbers, and small pixel particles. Everything here is decoration; the game never waits on it for state. */

export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, still() ? Math.min(ms, 60) : ms));

function anim(el, frames, opts) {
  if (!el || still()) return Promise.resolve();
  try {
    return el.animate(frames, opts).finished.catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

export function lunge(el, dy = -34, ms = 320, axis = "Y") {
  const t = (v) => `translate${axis}(${v}px)`;
  return anim(el, [
    { transform: `${t(0)} scale(1)` },
    { transform: `${t(dy * -0.18)} scale(0.96)`, offset: 0.25 },
    { transform: `${t(dy)} scale(1.08)`, offset: 0.55 },
    { transform: `${t(0)} scale(1)` },
  ], { duration: ms, easing: "cubic-bezier(.3,.7,.3,1)" });
}

export function windup(el) {
  return anim(el, [
    { transform: "translateY(0) scale(1)", filter: "brightness(1)" },
    { transform: "translateY(-10px) scale(1.07)", filter: "brightness(1.25)", offset: 0.7 },
    { transform: "translateY(-8px) scale(1.06)", filter: "brightness(1.2)" },
  ], { duration: 300, easing: "ease-out", fill: "forwards" });
}

export function strike(el, dy = 46, axis = "Y") {
  return anim(el, [
    { transform: "translateY(-8px) scale(1.06)" },
    { transform: `translate${axis}(${dy}px) scale(1.12)`, offset: 0.4 },
    { transform: "translateY(0) scale(1)" },
  ], { duration: 360, easing: "cubic-bezier(.5,0,.3,1)" });
}

export function hurt(el, big = false) {
  const x = big ? 10 : 6;
  return anim(el, [
    { transform: "translateX(0)", filter: "brightness(1)" },
    { transform: `translateX(${-x}px)`, filter: "brightness(3) saturate(0)", offset: 0.15 },
    { transform: `translateX(${x}px)`, filter: "brightness(1.6)", offset: 0.35 },
    { transform: `translateX(${-x / 2}px)`, filter: "brightness(1)", offset: 0.6 },
    { transform: "translateX(0)", filter: "brightness(1)" },
  ], { duration: big ? 420 : 320, easing: "ease-out" });
}

export function shake(el, power = 6) {
  return anim(el, [
    { transform: "translate(0,0)" },
    { transform: `translate(${power}px,${-power / 2}px)` },
    { transform: `translate(${-power}px,${power / 2}px)` },
    { transform: `translate(${power / 2}px,${power / 3}px)` },
    { transform: "translate(0,0)" },
  ], { duration: 260 });
}

/** A flash when something becomes ready. It leaves the element's own frame and glow alone. */
export function pulse(el) {
  return anim(el, [
    { filter: "brightness(1.9)", transform: "scale(1.03)" },
    { filter: "brightness(1)", transform: "scale(1)" },
  ], { duration: 420, easing: "steps(4, end)" });
}

export function pop(el) {
  return anim(el, [{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: 0.6 }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
}

export function flash(el, color) {
  return anim(el, [{ background: color, opacity: 0.9 }, { background: color, opacity: 0 }], { duration: 380, easing: "ease-out" });
}

export function die(el) {
  return anim(el, [
    { transform: "translateY(0) scale(1)", filter: "brightness(1)", opacity: 1 },
    { transform: "translateY(-6px) scale(1.06)", filter: "brightness(4) saturate(0)", opacity: 1, offset: 0.2 },
    { transform: "translateY(10px) scale(.9,.7)", filter: "brightness(2) blur(1px)", opacity: 0.6, offset: 0.6 },
    { transform: "translateY(24px) scale(1.2,.1)", filter: "brightness(1) blur(3px)", opacity: 0 },
  ], { duration: 720, easing: "ease-in", fill: "forwards" });
}

/** A number or a word that floats up from a point. */
export function float(layer, x, y, text, kind) {
  if (!layer) return;
  const el = document.createElement("div");
  el.className = `float ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  const dx = (Math.random() - 0.5) * 30;
  anim(el, [
    { transform: "translate(-50%,0) scale(.6)", opacity: 0 },
    { transform: `translate(calc(-50% + ${dx * 0.3}px),-18px) scale(1.25)`, opacity: 1, offset: 0.18 },
    { transform: `translate(calc(-50% + ${dx}px),-58px) scale(1)`, opacity: 1, offset: 0.7 },
    { transform: `translate(calc(-50% + ${dx}px),-74px) scale(.9)`, opacity: 0 },
  ], { duration: 1100, easing: "ease-out" }).then(() => el.remove());
  if (still()) setTimeout(() => el.remove(), 700);
}

const PARTICLE = {
  burn: { colors: ["#fff1a8", "#ffb347", "#ff6a2e", "#d23a1e"], up: true, n: 14, spread: 44, size: [3, 6] },
  poison: { colors: ["#d4ff9a", "#8be04e", "#4caf3a"], up: true, n: 10, spread: 40, size: [4, 7], round: true },
  bleed: { colors: ["#ff6b6b", "#c8283a", "#8a1424"], up: false, n: 12, spread: 30, size: [3, 5] },
  heal: { colors: ["#c8ffd8", "#7de0a0", "#ffffff"], up: true, n: 12, spread: 50, size: [3, 5], plus: true },
  armor: { colors: ["#cfe4ff", "#8eb8e8", "#ffffff"], up: false, n: 16, spread: 56, size: [2, 4], ring: true },
  thorns: { colors: ["#c8f0a0", "#7fbf6a"], up: false, n: 10, spread: 50, size: [2, 6] },
  hit: { colors: ["#ffffff", "#ffe08a", "#ffb347"], up: false, n: 12, spread: 60, size: [2, 5], burst: true },
  gold: { colors: ["#fff0b0", "#f0c14b", "#c8902e"], up: true, n: 10, spread: 40, size: [4, 6] },
  focus: { colors: ["#fff6c0", "#ffe07a"], up: true, n: 10, spread: 30, size: [2, 4] },
  seal: { colors: ["#b89cff", "#7a5cff", "#e0d4ff"], up: false, n: 12, spread: 40, size: [3, 5], ring: true },
};

export function particles(layer, x, y, kind) {
  const P = PARTICLE[kind];
  if (!layer || !P || still()) return;
  for (let i = 0; i < P.n; i += 1) {
    const el = document.createElement("i");
    el.className = `px-dot ${P.round ? "round" : ""}`;
    const size = P.size[0] + Math.random() * (P.size[1] - P.size[0]);
    el.style.width = el.style.height = `${Math.round(size)}px`;
    el.style.background = P.colors[i % P.colors.length];
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    layer.appendChild(el);
    let dx;
    let dy;
    if (P.ring) {
      const a = (i / P.n) * Math.PI * 2;
      dx = Math.cos(a) * P.spread;
      dy = Math.sin(a) * P.spread * 0.6;
    } else if (P.burst) {
      const a = Math.random() * Math.PI * 2;
      const r = P.spread * (0.4 + Math.random() * 0.6);
      dx = Math.cos(a) * r;
      dy = Math.sin(a) * r;
    } else {
      dx = (Math.random() - 0.5) * P.spread * 2;
      dy = P.up ? -(30 + Math.random() * 50) : 20 + Math.random() * 40;
    }
    const start = P.up ? `translate(${(Math.random() - 0.5) * P.spread}px, ${Math.random() * 20}px)` : "translate(0,0)";
    const ms = 500 + Math.random() * 500;
    el.animate(
      [
        { transform: `${start} scale(1)`, opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(${P.up ? 0.4 : 0.8})`, opacity: 0 },
      ],
      { duration: ms, easing: P.up ? "ease-out" : "cubic-bezier(.2,.6,.4,1)", delay: Math.random() * 120 }
    ).finished.then(() => el.remove()).catch(() => el.remove());
  }
}

/** Coins that fly from one point to another, for gold earned. */
export function coinsTo(layer, from, to, n = 6, src) {
  if (!layer || still()) return;
  for (let i = 0; i < Math.min(10, n); i += 1) {
    const el = document.createElement("img");
    el.className = "fly-coin";
    el.src = src;
    el.style.left = `${from.x}px`;
    el.style.top = `${from.y}px`;
    layer.appendChild(el);
    const mid = { x: (from.x + to.x) / 2 + (Math.random() - 0.5) * 80, y: Math.min(from.y, to.y) - 40 - Math.random() * 40 };
    el.animate(
      [
        { transform: "translate(-50%,-50%) scale(.4)", opacity: 0 },
        { transform: `translate(calc(-50% + ${mid.x - from.x}px), calc(-50% + ${mid.y - from.y}px)) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${to.x - from.x}px), calc(-50% + ${to.y - from.y}px)) scale(.6)`, opacity: 0.9 },
      ],
      { duration: 700 + i * 40, delay: i * 50, easing: "cubic-bezier(.4,0,.6,1)" }
    ).finished.then(() => el.remove()).catch(() => el.remove());
  }
}

/** The big coin: spins in the air and lands on a face. */
export async function spinCoin(coinEl, faceEl, frontSrc, backSrc, finalSrc) {
  if (!coinEl) return;
  if (still()) {
    faceEl.src = finalSrc;
    return;
  }
  coinEl.classList.add("airborne");
  let flips = 0;
  const swap = setInterval(() => {
    flips += 1;
    faceEl.src = flips % 2 ? backSrc : frontSrc;
  }, 70);
  await anim(coinEl, [
    { transform: "translateY(0) rotateX(0deg) scale(1)" },
    { transform: "translateY(-70px) rotateX(900deg) scale(1.15)", offset: 0.45 },
    { transform: "translateY(4px) rotateX(1800deg) scale(1)", offset: 0.85 },
    { transform: "translateY(0) rotateX(1800deg) scale(1)" },
  ], { duration: 560, easing: "cubic-bezier(.25,.6,.4,1)" });
  clearInterval(swap);
  faceEl.src = finalSrc;
  coinEl.classList.remove("airborne");
  await anim(coinEl, [{ transform: "scale(1.16)" }, { transform: "scale(.94)" }, { transform: "scale(1)" }], { duration: 160 });
}

/** A big hit: time slows, coins streak from the row into the foe, the screen jolts.
 *  Long skills (4+ coins) and combo finishers get it. Five coins get the full show. */
export async function bigHit({ stage, layer, from, to, span = 4, finisher = false, src }) {
  if (!stage || !layer) return;
  const grand = span >= 5 || (finisher && span >= 4);
  const banner = span >= 5 ? "Five-coin strike!" : finisher ? "Finisher!" : "Big hit!";
  if (still()) {
    float(layer, to.x, to.y - 50, banner, "banner");
    return;
  }
  stage.classList.add("slowmo");
  const veil = document.createElement("div");
  veil.className = `bighit-veil ${grand ? "grand" : ""}`;
  layer.appendChild(veil);
  float(layer, (from.x + to.x) / 2, Math.min(from.y, to.y) + 40, banner, grand ? "banner grand" : "banner");
  // Coins streak from the row to the foe, one after another.
  const n = Math.min(10, span * 2);
  for (let i = 0; i < n; i += 1) {
    const el = document.createElement("img");
    el.className = "fly-coin streak";
    el.src = src;
    el.style.left = `${from.x}px`;
    el.style.top = `${from.y}px`;
    layer.appendChild(el);
    const wob = (Math.random() - 0.5) * 70;
    el.animate(
      [
        { transform: "translate(-50%,-50%) scale(.5) rotate(0deg)", opacity: 0 },
        { transform: `translate(calc(-50% + ${(to.x - from.x) * 0.45 + wob}px), calc(-50% + ${(to.y - from.y) * 0.45 - 30}px)) scale(1.2) rotate(360deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(calc(-50% + ${to.x - from.x}px), calc(-50% + ${to.y - from.y}px)) scale(.7) rotate(720deg)`, opacity: 1 },
      ],
      { duration: 420, delay: i * 38, easing: "cubic-bezier(.5,0,.8,.6)" }
    ).finished.then(() => el.remove()).catch(() => el.remove());
  }
  await wait(420 + n * 38);
  const ring = document.createElement("i");
  ring.className = `impact-ring ${grand ? "grand" : ""}`;
  ring.style.left = `${to.x}px`;
  ring.style.top = `${to.y}px`;
  layer.appendChild(ring);
  setTimeout(() => ring.remove(), 600);
  particles(layer, to.x, to.y, "hit");
  particles(layer, to.x, to.y, "gold");
  if (grand) particles(layer, to.x, to.y, "seal");
  stage.classList.remove("slowmo");
  shake(stage, grand ? 14 : 9);
  setTimeout(() => veil.remove(), 500);
  await wait(grand ? 160 : 90);
}
