/** Creature drawings. One shape per kind of creature; a tint turns the same shape into a new one.
 *  Hard pixels, light from the upper left, same frame as the fighters.
 */

export const FRAME = { w: 48, h: 64 };
export const INK = [14, 10, 12];
export const WHITE = [252, 250, 244];

export function blank() {
  return Array.from({ length: FRAME.h }, () => Array(FRAME.w).fill(null));
}

export function plot(g, x, y, c) {
  x = Math.trunc(x);
  y = Math.trunc(y);
  if (!c || y < 0 || x < 0 || y >= g.length || x >= g[0].length) return;
  g[y][x] = c;
}

export function rect(g, x, y, w, h, c) {
  for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) plot(g, x + xx, y + yy, c);
}

export function outline(g) {
  const add = [];
  for (let y = 0; y < g.length; y += 1) {
    for (let x = 0; x < g[0].length; x += 1) {
      if (g[y][x]) continue;
      for (const [dy, dx] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        if (g[y + dy]?.[x + dx]) {
          add.push([x, y]);
          break;
        }
      }
    }
  }
  for (const [x, y] of add) g[y][x] = INK;
}

/** Shade of a round body at a point, -1..1 from its centre. */
export function tone(ramp, nx, ny) {
  const t = -(nx + ny) / 2;
  if (t > 0.42) return ramp.h;
  if (t > 0.04) return ramp.l;
  if (t > -0.36) return ramp.m;
  return ramp.d;
}

export function ball(g, cx, cy, rx, ry, ramp) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1.04) plot(g, x, y, tone(ramp, nx, ny));
    }
  }
}

/** A column-shaded strip: light on the left, dark on the right. */
function side(x, cx, ramp, top = false) {
  if (top && x < cx) return ramp.h;
  if (x < cx - 1) return ramp.l;
  if (x > cx + 1) return ramp.d;
  return ramp.m;
}

function rows(g, cx, top, halves, ramp) {
  halves.forEach((hw, i) => {
    for (let x = cx - hw; x <= cx + hw; x += 1) plot(g, x, top + i, side(x, cx, ramp, i < 2));
  });
}

export function block(g, x, y, w, h, ramp) {
  rect(g, x, y, w, h, ramp.m);
  rect(g, x, y, 1, h, ramp.l);
  rect(g, x + w - 1, y, 1, h, ramp.d);
  rect(g, x, y + h - 1, w, 1, ramp.d);
  rect(g, x, y, w - 1, 1, ramp.h);
}

export const GOLD = { h: [255, 236, 180], l: [232, 186, 70], m: [168, 114, 32], d: [104, 66, 16] };
export const IRON = { h: [176, 180, 190], l: [120, 124, 136], m: [72, 76, 88], d: [38, 40, 50] };
const RUST = { h: [214, 206, 196], l: [164, 150, 140], m: [118, 96, 86], d: [74, 54, 48] };
export const WOOD = { h: [186, 138, 84], l: [136, 88, 48], m: [96, 60, 34], d: [58, 36, 22] };
const SCLERA = { h: [255, 255, 255], l: [240, 236, 228], m: [204, 196, 196], d: [150, 138, 156] };

export const TINTS = {
  moss: { h: [190, 240, 150], l: [116, 196, 92], m: [62, 142, 70], d: [30, 86, 56] },
  magma: { h: [255, 226, 130], l: [250, 142, 44], m: [204, 70, 30], d: [120, 30, 26] },
  royal: { h: [176, 226, 255], l: [86, 160, 236], m: [44, 100, 190], d: [24, 52, 120] },
  dusk: { h: [150, 124, 150], l: [104, 80, 110], m: [66, 48, 76], d: [36, 24, 46] },
  blood: { h: [236, 120, 110], l: [176, 52, 58], m: [116, 26, 40], d: [64, 12, 26] },
  bone: { h: [255, 250, 232], l: [232, 222, 196], m: [186, 172, 146], d: [126, 112, 98] },
  ash: { h: [206, 204, 210], l: [158, 156, 168], m: [108, 106, 122], d: [64, 62, 78] },
  flesh: { h: [250, 170, 160], l: [214, 104, 104], m: [156, 58, 74], d: [94, 30, 52] },
  void: { h: [164, 140, 220], l: [104, 78, 170], m: [60, 42, 112], d: [30, 20, 62] },
  amber: { h: [255, 244, 170], l: [250, 196, 60], m: [204, 120, 24], d: [120, 60, 14] },
  venom: { h: [220, 255, 170], l: [150, 230, 80], m: [70, 160, 50], d: [30, 90, 40] },
  mist: { h: [244, 252, 255], l: [202, 226, 240], m: [146, 180, 210], d: [92, 118, 166] },
  plum: { h: [226, 160, 236], l: [172, 92, 196], m: [112, 50, 140], d: [62, 24, 84] },
  cream: { h: [255, 246, 226], l: [236, 218, 188], m: [196, 170, 138], d: [140, 112, 92] },
  stone: { h: [176, 178, 172], l: [132, 134, 132], m: [92, 94, 98], d: [54, 54, 64] },
  night: { h: [96, 84, 140], l: [56, 44, 96], m: [32, 24, 62], d: [16, 12, 34] },
};

function crown(g, cx, y, half) {
  rect(g, cx - half, y, half * 2 + 1, 4, GOLD.m);
  rect(g, cx - half, y, half * 2 + 1, 1, GOLD.l);
  rect(g, cx + 2, y + 1, half - 1, 3, GOLD.d);
  for (const x of [cx - half, cx - 1, cx + half - 2]) {
    rect(g, x, y - 3, 3, 3, GOLD.l);
    plot(g, x + 1, y - 4, GOLD.h);
    plot(g, x + 2, y - 2, GOLD.m);
  }
  plot(g, cx, y + 2, [220, 60, 70]);
  plot(g, cx - half + 2, y + 2, [90, 170, 240]);
  plot(g, cx + half - 2, y + 2, [90, 170, 240]);
}

function slime(g, ramp, { big = false } = {}) {
  const cx = 24;
  const base = 59;
  const rx = big ? 21 : 18;
  const ry = big ? 31 : 22;
  for (let y = base - ry; y <= base; y += 1) {
    const k = (base - y) / ry;
    const hw = k < 0.1 ? rx + 1 : Math.round(rx * (1 - k ** 2.6) ** (1 / 2.6));
    for (let x = cx - hw; x <= cx + hw; x += 1) plot(g, x, y, tone(ramp, (x - cx) / (rx + 1), 0.8 - 1.8 * k));
  }
  for (let x = cx - rx - 2; x <= cx + rx + 2; x += 1) {
    if ((x + 40) % 5 !== 0) plot(g, x, base + 1, ramp.d);
  }
  const top = base - ry;
  const eyeY = base - Math.round(ry * 0.52);
  const gap = big ? 7 : 5;
  rect(g, cx - Math.round(rx * 0.55), top + Math.round(ry * 0.22), 3, 2, WHITE);
  plot(g, cx - Math.round(rx * 0.55) - 1, top + Math.round(ry * 0.22) + 3, WHITE);
  for (const x of [cx - gap - 2, cx + gap - 1]) {
    rect(g, x, eyeY, 3, 5, INK);
    plot(g, x, eyeY, WHITE);
  }
  rect(g, cx - 2, eyeY + 7, 4, 1, INK);
  plot(g, cx - 3, eyeY + 6, INK);
  plot(g, cx + 2, eyeY + 6, INK);
  plot(g, cx + Math.round(rx * 0.5), base - 5, ramp.l);
  plot(g, cx + Math.round(rx * 0.5) + 2, base - 8, ramp.l);
  plot(g, cx - Math.round(rx * 0.6), base - 4, ramp.h);
  if (big) crown(g, cx, top - 2, 8);
}

function bat(g, ramp, eye) {
  const cx = 24;
  const oy = 7;
  const topAt = (i) => (i <= 11 ? 27 - i : 16 + (i - 11) * 2) + oy;
  const bottomAt = (i) => 38 - Math.round(i * 0.55) - [0, 2, 3, 3, 2, 1][i % 6] + oy;
  for (let i = 0; i <= 16; i += 1) {
    for (const dir of [-1, 1]) {
      const x = cx + dir * (6 + i);
      const left = dir < 0;
      for (let y = topAt(i); y <= bottomAt(i); y += 1) plot(g, x, y, left ? ramp.m : ramp.d);
      plot(g, x, topAt(i), left ? ramp.h : ramp.l);
      plot(g, x, topAt(i) + 1, left ? ramp.l : ramp.m);
      if (i === 6 || i === 12) {
        for (let y = topAt(i); y <= bottomAt(i); y += 1) plot(g, x, y, left ? ramp.l : ramp.m);
      }
    }
  }
  ball(g, cx, 32 + oy, 6, 8, ramp);
  ball(g, cx, 22 + oy, 6, 5, ramp);
  for (const dir of [-1, 1]) {
    const x = dir < 0 ? cx - 6 : cx + 3;
    rect(g, x + (dir < 0 ? 0 : 2), 13 + oy, 2, 2, dir < 0 ? ramp.l : ramp.m);
    rect(g, x + (dir < 0 ? 0 : 1), 15 + oy, 3, 2, dir < 0 ? ramp.l : ramp.m);
    rect(g, x, 17 + oy, 4, 2, dir < 0 ? ramp.l : ramp.m);
    plot(g, x + 1 + (dir < 0 ? 0 : 1), 16 + oy, [226, 140, 150]);
  }
  rect(g, cx - 4, 21 + oy, 2, 2, eye);
  rect(g, cx + 2, 21 + oy, 2, 2, eye);
  plot(g, cx - 4, 21 + oy, WHITE);
  plot(g, cx + 2, 21 + oy, WHITE);
  rect(g, cx - 2, 25 + oy, 4, 1, INK);
  plot(g, cx - 2, 26 + oy, WHITE);
  plot(g, cx + 1, 26 + oy, WHITE);
  rect(g, cx - 2, 30 + oy, 4, 6, ramp.l);
  rect(g, cx - 3, 40 + oy, 2, 2, ramp.d);
  rect(g, cx + 1, 40 + oy, 2, 2, ramp.d);
}

function skull(g, cx, top, ramp, glow) {
  rows(g, cx, top, [3, 5, 6, 7, 7, 7, 7, 7, 6, 5, 4, 4, 3], ramp);
  rect(g, cx - 4, top + 5, 3, 3, INK);
  rect(g, cx + 2, top + 5, 3, 3, INK);
  plot(g, cx - 3, top + 6, glow);
  plot(g, cx + 3, top + 6, glow);
  rect(g, cx, top + 8, 1, 2, INK);
  rect(g, cx - 3, top + 11, 7, 1, WHITE);
  for (const x of [cx - 2, cx, cx + 2]) plot(g, x, top + 11, ramp.d);
  rect(g, cx - 4, top + 10, 9, 1, ramp.d);
}

function ribs(g, cx, top, ramp) {
  rect(g, cx - 1, top - 1, 3, 13, ramp.m);
  [8, 8, 7, 6, 5].forEach((hw, i) => {
    for (let x = cx - hw; x <= cx + hw; x += 1) plot(g, x, top + i * 2, side(x, cx, ramp));
  });
}

function skeleton(g, ramp, glow, { knight = false } = {}) {
  const cx = 24;
  rect(g, 40, 10, 2, 20, RUST.l);
  rect(g, 41, 10, 1, 20, RUST.m);
  plot(g, 40, 9, RUST.h);
  plot(g, 40, 15, RUST.d);
  plot(g, 41, 22, RUST.d);
  rect(g, 37, 29, 8, 2, WOOD.m);
  rect(g, 37, 29, 8, 1, WOOD.h);
  rect(g, 40, 31, 2, 4, WOOD.d);
  skull(g, cx, 5, ramp, glow);
  rect(g, cx - 1, 18, 3, 3, ramp.m);
  rect(g, 15, 21, 19, 2, ramp.l);
  rect(g, 26, 21, 8, 2, ramp.m);
  ribs(g, cx, 24, ramp);
  rect(g, cx - 1, 34, 3, 3, ramp.m);
  rect(g, 18, 36, 13, 2, ramp.l);
  rect(g, 26, 36, 5, 2, ramp.m);
  rect(g, 19, 38, 11, 2, ramp.m);
  rect(g, 23, 38, 3, 1, INK);
  rect(g, 13, 21, 3, 3, ramp.h);
  rect(g, 13, 24, 2, 9, ramp.l);
  rect(g, 12, 33, 3, 2, ramp.h);
  rect(g, 12, 35, 2, 8, ramp.l);
  rect(g, 11, 43, 4, 3, ramp.l);
  rect(g, 33, 21, 3, 3, ramp.l);
  rect(g, 34, 24, 2, 8, ramp.m);
  rect(g, 34, 32, 6, 2, ramp.m);
  rect(g, 38, 30, 4, 4, ramp.l);
  for (const [x, shade] of [[19, ramp.l], [28, ramp.m]]) {
    rect(g, x, 40, 2, 9, shade);
    rect(g, x - 1, 49, 4, 2, ramp.h);
    rect(g, x, 51, 2, 7, shade);
    rect(g, x - 2, 58, 6, 2, shade);
  }
  if (knight) {
    rect(g, 16, 3, 17, 6, IRON.m);
    rect(g, 16, 3, 8, 6, IRON.l);
    rect(g, 17, 3, 15, 1, IRON.h);
    rect(g, 29, 4, 4, 5, IRON.d);
    rect(g, 15, 9, 19, 1, IRON.d);
    rect(g, cx, 9, 1, 4, IRON.l);
    rect(g, cx - 1, 0, 3, 3, [176, 44, 52]);
    rect(g, 17, 23, 15, 8, IRON.m);
    rect(g, 17, 23, 6, 8, IRON.l);
    rect(g, 17, 23, 15, 1, IRON.h);
    rect(g, 28, 24, 4, 7, IRON.d);
    ball(g, 10, 37, 7, 9, IRON);
    rect(g, 9, 30, 3, 15, GOLD.m);
    rect(g, 5, 36, 11, 3, GOLD.m);
    plot(g, 10, 37, GOLD.h);
  }
}

function lich(g, ramp, glow, robe) {
  const cx = 24;
  rect(g, 6, 8, 2, 52, WOOD.m);
  rect(g, 6, 8, 1, 52, WOOD.l);
  ball(g, 6.5, 6, 3.5, 3.5, glow);
  plot(g, 5, 4, WHITE);
  for (let y = 20; y <= 60; y += 1) {
    const hw = 9 + Math.floor((y - 20) / 5);
    for (let x = cx - hw; x <= cx + hw; x += 1) {
      if (y > 58 && (x + 60) % 4 === 0) continue;
      plot(g, x, y, side(x, cx, robe, y < 22));
    }
  }
  rect(g, 14, 12, 4, 10, robe.m);
  rect(g, 14, 12, 1, 10, robe.l);
  rect(g, 31, 12, 4, 10, robe.d);
  plot(g, 14, 11, robe.l);
  plot(g, 34, 11, robe.d);
  rect(g, 20, 22, 9, 11, INK);
  [4, 4, 3, 3, 2].forEach((hw, i) => {
    for (let x = cx - hw; x <= cx + hw; x += 1) plot(g, x, 23 + i * 2, side(x, cx, ramp));
  });
  rect(g, cx, 22, 1, 11, ramp.m);
  rect(g, 15, 36, 19, 2, GOLD.m);
  rect(g, 15, 36, 9, 1, GOLD.h);
  rect(g, cx - 1, 38, 3, 21, GOLD.m);
  rect(g, cx - 1, 38, 1, 21, GOLD.l);
  for (let i = 0; i < 12; i += 1) {
    rect(g, 13 - Math.floor(i / 2), 22 + i, 5, 1, robe.l);
    rect(g, 31 + Math.floor(i / 2), 22 + i, 5, 1, robe.d);
  }
  rect(g, 5, 33, 5, 3, ramp.l);
  plot(g, 6, 34, ramp.d);
  plot(g, 8, 34, ramp.d);
  rect(g, 37, 31, 5, 3, ramp.m);
  plot(g, 38, 32, ramp.d);
  plot(g, 40, 32, ramp.d);
  ball(g, 40, 25, 3, 4, glow);
  plot(g, 40, 20, glow.l);
  plot(g, 39, 24, WHITE);
  skull(g, cx, 6, ramp, glow.l);
  crown(g, cx, 3, 7);
}

function tendril(g, x0, y0, len, phase, ramp) {
  for (let k = 0; k < len; k += 1) {
    const x = x0 + Math.round(Math.sin(k / 2.2 + phase) * 1.6);
    plot(g, x, y0 + k, ramp.m);
    plot(g, x + 1, y0 + k, ramp.d);
  }
  plot(g, x0 + Math.round(Math.sin((len - 1) / 2.2 + phase) * 1.6), y0 + len - 1, ramp.l);
}

function eyeball(g, cx, cy, r, flesh, iris, irisR) {
  for (let y = cy - r; y <= cy + r; y += 1) {
    for (let x = cx - r; x <= cx + r; x += 1) {
      const nx = (x - cx) / r;
      const ny = (y - cy) / r;
      if (nx * nx + ny * ny > 1.04) continue;
      const lid = ny < -0.52 - 0.18 * nx * nx || ny > 0.72;
      plot(g, x, y, tone(lid ? flesh : SCLERA, nx, ny));
    }
  }
  ball(g, cx - 1, cy + 1, irisR, irisR, iris);
  rect(g, cx - 2, cy - irisR + 2, 2, irisR * 2 - 3, INK);
  rect(g, cx - 3, cy - 1, 4, 5, INK);
  rect(g, cx - irisR, cy - irisR + 1, 2, 2, WHITE);
}

function watcher(g, flesh, iris) {
  for (const [x, len, phase] of [[15, 12, 0], [20, 16, 1.4], [25, 14, 2.6], [30, 17, 0.7], [34, 11, 3.4]]) {
    tendril(g, x, 38, len, phase, flesh);
  }
  eyeball(g, 24, 27, 14, flesh, iris, 6);
  for (const [x, y] of [[12, 28], [13, 29], [14, 29], [35, 24], [34, 25], [33, 32], [34, 33]]) plot(g, x, y, [214, 80, 90]);
}

function gazer(g, flesh, iris) {
  for (const [x, len, phase] of [[13, 9, 0], [19, 12, 1.4], [25, 10, 2.6], [31, 12, 0.7], [36, 8, 3.4]]) {
    tendril(g, x, 49, len, phase, flesh);
  }
  for (const [x0, x1, y1] of [[13, 6, 9], [20, 16, 4], [28, 31, 4], [35, 42, 9]]) {
    const steps = 22 - y1;
    for (let k = 0; k <= steps; k += 1) {
      const x = Math.round(x0 + ((x1 - x0) * k) / steps);
      plot(g, x, 22 - k, flesh.m);
      plot(g, x + 1, 22 - k, flesh.d);
    }
    ball(g, x1 + 0.5, y1 - 1, 3, 3, SCLERA);
    rect(g, x1, y1 - 1, 2, 2, iris.m);
    plot(g, x1, y1 - 1, INK);
  }
  eyeball(g, 24, 33, 17, flesh, iris, 7);
  rect(g, 15, 46, 19, 3, INK);
  for (let x = 16; x <= 32; x += 2) {
    plot(g, x, 46, WHITE);
    plot(g, x + 1, 48, WHITE);
  }
}

function ghost(g, ramp, glow) {
  const cx = 24;
  const halves = [3, 5, 7, 8, 9, 10, 10];
  for (let y = 8; y <= 46; y += 1) {
    const i = y - 8;
    const hw = i < halves.length ? halves[i] : y < 30 ? 11 : Math.min(13, 11 + Math.floor((y - 30) / 6));
    for (let x = cx - hw; x <= cx + hw; x += 1) plot(g, x, y, tone(ramp, (x - cx) / 14, (y - 26) / 22));
  }
  for (let x = cx - 13; x <= cx + 13; x += 1) {
    const len = [7, 6, 4, 1, 3, 5][(x + 36) % 6];
    for (let y = 47; y < 47 + len; y += 1) plot(g, x, y, tone(ramp, (x - cx) / 14, (y - 26) / 22));
  }
  rect(g, 8, 27, 5, 4, ramp.l);
  rect(g, 6, 24, 4, 4, ramp.h);
  rect(g, 36, 27, 5, 4, ramp.d);
  rect(g, 39, 24, 4, 4, ramp.m);
  for (const x of [18, 26]) {
    rect(g, x, 17, 4, 6, INK);
    rect(g, x + 1, 16, 2, 1, INK);
    rect(g, x + 1, 19, 2, 2, glow);
  }
  rect(g, 22, 26, 4, 5, INK);
  rect(g, 23, 25, 2, 1, INK);
  rect(g, 23, 31, 2, 1, INK);
}

function shroom(g, cap, stem) {
  const cx = 24;
  for (let y = 33; y <= 56; y += 1) {
    const hw = 7 + Math.floor((y - 33) / 9);
    for (let x = cx - hw; x <= cx + hw; x += 1) plot(g, x, y, side(x, cx, stem));
  }
  rect(g, 11, 43, 5, 3, stem.l);
  rect(g, 33, 43, 5, 3, stem.d);
  rect(g, 15, 56, 8, 4, stem.m);
  rect(g, 15, 56, 8, 1, stem.l);
  rect(g, 26, 56, 8, 4, stem.d);
  rect(g, 26, 56, 8, 1, stem.m);
  for (let y = 12; y <= 30; y += 1) {
    for (let x = cx - 19; x <= cx + 19; x += 1) {
      const nx = (x - cx) / 19;
      const ny = (y - 30) / 18;
      if (nx * nx + ny * ny <= 1.03) plot(g, x, y, tone(cap, nx, ny * 2 + 1));
    }
  }
  rect(g, 5, 31, 39, 1, cap.d);
  for (let x = 8; x <= 40; x += 1) plot(g, x, 32, x % 2 ? stem.d : stem.m);
  const spot = { h: WHITE, l: [250, 240, 224], m: [226, 210, 196], d: [190, 170, 170] };
  ball(g, 14, 23, 3, 2, spot);
  ball(g, 25, 17, 3, 2, spot);
  ball(g, 35, 24, 2, 2, spot);
  rect(g, 20, 27, 2, 2, spot.l);
  rect(g, 30, 28, 2, 1, spot.m);
  for (const x of [19, 27]) {
    rect(g, x, 40, 3, 4, INK);
    plot(g, x, 40, WHITE);
  }
  plot(g, 18, 38, INK);
  plot(g, 19, 39, INK);
  plot(g, 30, 38, INK);
  plot(g, 29, 39, INK);
  rect(g, 22, 48, 5, 1, INK);
  plot(g, 21, 49, INK);
  plot(g, 27, 49, INK);
  for (const [x, y] of [[4, 12], [43, 9], [45, 20], [2, 24], [39, 4]]) plot(g, x, y, cap.h);
}

function golem(g, ramp, rune) {
  block(g, 14, 43, 9, 14, ramp);
  block(g, 26, 43, 9, 14, ramp);
  block(g, 12, 56, 12, 4, ramp);
  block(g, 25, 56, 12, 4, ramp);
  for (let y = 18; y <= 43; y += 1) {
    const hw = y < 28 ? 13 : 13 - Math.floor((y - 28) / 5);
    for (let x = 24 - hw; x <= 24 + hw; x += 1) plot(g, x, y, side(x, 24, ramp, y < 20));
  }
  block(g, 4, 28, 8, 15, ramp);
  block(g, 37, 28, 8, 15, ramp);
  ball(g, 8, 23, 6, 6, ramp);
  ball(g, 40, 23, 6, 6, ramp);
  ball(g, 8, 47, 6, 5, ramp);
  ball(g, 40, 47, 6, 5, ramp);
  block(g, 19, 8, 11, 10, ramp);
  rect(g, 20, 16, 9, 2, ramp.d);
  rect(g, 21, 12, 3, 2, rune.l);
  rect(g, 26, 12, 3, 2, rune.l);
  plot(g, 21, 12, rune.h);
  plot(g, 26, 12, rune.h);
  rect(g, 23, 25, 3, 7, rune.m);
  rect(g, 21, 27, 7, 3, rune.m);
  rect(g, 23, 27, 3, 3, rune.h);
  for (const [x, y] of [[16, 21], [17, 22], [18, 23], [18, 24], [30, 34], [31, 35], [31, 36], [32, 37], [7, 34], [8, 35], [41, 31], [41, 32]]) {
    plot(g, x, y, INK);
  }
  const moss = [96, 150, 76];
  rect(g, 4, 18, 6, 1, moss);
  rect(g, 5, 19, 3, 1, moss);
  rect(g, 37, 17, 5, 1, moss);
  rect(g, 20, 8, 4, 1, moss);
}

/** A cutpurse rat: hunched, hooded, clutching a sack of stolen coin. */
function rat(g, fur, cloth) {
  const cx = 22;
  // tail
  for (let i = 0; i < 16; i += 1) {
    const x = 34 + Math.round(i * 0.7);
    const y = 54 - Math.round(Math.sin(i / 3) * 4) - Math.floor(i / 4);
    plot(g, x, y, [214, 150, 150]);
    plot(g, x, y + 1, [170, 104, 112]);
  }
  // body and hood
  ball(g, cx, 42, 12, 14, cloth);
  ball(g, cx - 1, 26, 10, 9, cloth);
  // face in the hood
  ball(g, cx - 3, 28, 6, 5, fur);
  rows(g, cx - 9, 29, [3, 2, 2, 1], fur);
  plot(g, cx - 12, 30, [60, 36, 40]);
  plot(g, cx - 12, 29, [240, 160, 170]);
  rect(g, cx - 5, 26, 2, 2, [255, 214, 90]);
  plot(g, cx - 5, 26, WHITE);
  rect(g, cx - 1, 26, 2, 2, [255, 214, 90]);
  plot(g, cx - 1, 26, WHITE);
  // whiskers
  for (const [x, y] of [[cx - 13, 31], [cx - 14, 31], [cx - 13, 33], [cx - 14, 34]]) plot(g, x, y, fur.h);
  // ears out of the hood
  ball(g, cx - 8, 18, 3, 3, fur);
  ball(g, cx + 5, 18, 3, 3, fur);
  plot(g, cx - 8, 18, [226, 140, 150]);
  plot(g, cx + 5, 18, [226, 140, 150]);
  // dagger hand
  ball(g, cx - 11, 42, 3, 3, fur);
  rect(g, cx - 12, 33, 2, 8, [200, 206, 216]);
  plot(g, cx - 12, 33, WHITE);
  rect(g, cx - 13, 41, 4, 1, WOOD.d);
  // coin sack
  ball(g, cx + 12, 46, 7, 8, WOOD);
  rect(g, cx + 10, 37, 5, 2, WOOD.d);
  for (const [x, y] of [[cx + 9, 35], [cx + 12, 34], [cx + 15, 36]]) {
    rect(g, x, y, 3, 3, GOLD.l);
    plot(g, x, y, GOLD.h);
    plot(g, x + 2, y + 2, GOLD.d);
  }
  rect(g, cx + 10, 46, 4, 1, WOOD.d);
  // feet
  rect(g, cx - 8, 56, 6, 3, fur.d);
  rect(g, cx + 2, 56, 6, 3, fur.d);
}

/** A cinder imp: horned, grinning, a flame cupped in one hand. */
function imp(g, skin, fire) {
  const cx = 24;
  // tail
  for (let i = 0; i < 12; i += 1) plot(g, cx + 9 + i, 50 - Math.round(Math.sin(i / 2.5) * 3), skin.d);
  rect(g, cx + 20, 45, 3, 3, skin.m);
  // legs
  rect(g, cx - 7, 48, 5, 10, skin.m);
  rect(g, cx + 2, 48, 5, 10, skin.d);
  rect(g, cx - 8, 57, 7, 2, skin.d);
  rect(g, cx + 2, 57, 7, 2, skin.d);
  // body
  ball(g, cx, 40, 10, 11, skin);
  rect(g, cx - 4, 42, 8, 1, skin.d);
  // head
  ball(g, cx, 24, 11, 10, skin);
  // horns
  for (let i = 0; i < 8; i += 1) {
    plot(g, cx - 9 - Math.floor(i / 2), 16 - i, i < 4 ? [80, 56, 50] : [60, 40, 38]);
    plot(g, cx - 8 - Math.floor(i / 2), 16 - i, [110, 80, 70]);
    plot(g, cx + 9 + Math.floor(i / 2), 16 - i, [60, 40, 38]);
    plot(g, cx + 8 + Math.floor(i / 2), 16 - i, [90, 64, 56]);
  }
  // eyes and grin
  rect(g, cx - 6, 22, 4, 3, fire.h);
  rect(g, cx + 2, 22, 4, 3, fire.h);
  plot(g, cx - 5, 23, INK);
  plot(g, cx + 3, 23, INK);
  rect(g, cx - 6, 29, 12, 2, INK);
  for (const x of [cx - 5, cx - 2, cx + 1, cx + 4]) plot(g, x, 29, WHITE);
  plot(g, cx - 7, 28, INK);
  plot(g, cx + 6, 28, INK);
  // arms
  ball(g, cx - 12, 38, 3, 6, skin);
  ball(g, cx + 12, 36, 3, 5, skin);
  // flame in hand: a teardrop, hot at the core
  for (let y = 14; y <= 33; y += 1) {
    const t = (y - 14) / 19;
    const hw = Math.round(Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * 5 * (t < 0.85 ? 1 : (1 - t) * 6));
    for (let x = cx + 14 - hw; x <= cx + 14 + hw; x += 1) {
      const d = Math.abs(x - (cx + 14)) / Math.max(1, hw);
      plot(g, x, y, d > 0.7 ? [204, 70, 30] : d > 0.35 ? [250, 142, 44] : t > 0.45 ? [255, 236, 150] : [255, 196, 70]);
    }
  }
  plot(g, cx + 12, 11, [250, 142, 44]);
  plot(g, cx + 16, 9, [204, 70, 30]);
  // wings
  for (let i = 0; i < 8; i += 1) {
    for (let y = 30 + i; y < 38; y += 1) plot(g, cx - 13 - i, y - i, i % 3 ? skin.d : skin.m);
  }
}

/** A coiled asp with a flared hood and a hypnotic eye. */
function snake(g, scale, eye) {
  const cx = 24;
  // coils
  ball(g, cx, 54, 18, 6, scale);
  ball(g, cx - 2, 48, 14, 5, scale);
  ball(g, cx + 1, 43, 10, 4, scale);
  for (let x = cx - 16; x <= cx + 16; x += 4) plot(g, x, 54, scale.d);
  // neck
  for (let y = 18; y < 42; y += 1) {
    const hw = 4;
    const sway = Math.round(Math.sin(y / 5) * 2);
    for (let x = cx - hw + sway; x <= cx + hw + sway; x += 1) plot(g, x, y, x < cx + sway ? scale.l : scale.m);
    plot(g, cx + sway, y, y % 3 ? [236, 220, 150] : [210, 190, 120]);
  }
  // hood
  for (let y = 12; y < 30; y += 1) {
    const t = (y - 12) / 18;
    const hw = Math.round(5 + Math.sin(t * Math.PI) * 9);
    for (let x = cx - hw; x <= cx + hw; x += 1) {
      const edge = Math.abs(x - cx) > hw - 2;
      plot(g, x, y, edge ? scale.d : x < cx ? scale.l : scale.m);
    }
  }
  // hood markings
  for (const [x, y] of [[cx - 8, 19], [cx + 7, 19], [cx - 7, 23], [cx + 6, 23]]) rect(g, x, y, 2, 2, eye.d);
  // head
  ball(g, cx, 12, 6, 5, scale);
  rect(g, cx - 4, 10, 3, 3, eye.h);
  rect(g, cx + 2, 10, 3, 3, eye.h);
  rect(g, cx - 3, 10, 1, 3, INK);
  rect(g, cx + 3, 10, 1, 3, INK);
  // tongue
  rect(g, cx, 17, 1, 3, [220, 50, 70]);
  plot(g, cx - 1, 20, [220, 50, 70]);
  plot(g, cx + 1, 20, [220, 50, 70]);
}

/** A gore brute: a hulking ogre with a spiked club. */
function brute(g, skin, iron) {
  const cx = 22;
  // legs
  block(g, cx - 10, 46, 8, 12, { h: [140, 96, 70], l: [120, 80, 58], m: [96, 62, 44], d: [62, 40, 30] });
  block(g, cx + 2, 46, 8, 12, { h: [140, 96, 70], l: [120, 80, 58], m: [96, 62, 44], d: [62, 40, 30] });
  rect(g, cx - 11, 57, 10, 2, INK);
  rect(g, cx + 1, 57, 10, 2, INK);
  // belly
  ball(g, cx, 37, 15, 13, skin);
  // belt
  rect(g, cx - 14, 44, 28, 3, WOOD.d);
  rect(g, cx - 2, 44, 4, 3, iron.l);
  // head
  ball(g, cx, 18, 9, 8, skin);
  rect(g, cx - 6, 16, 4, 2, WHITE);
  rect(g, cx + 2, 16, 4, 2, WHITE);
  plot(g, cx - 4, 16, INK);
  plot(g, cx + 4, 16, INK);
  rect(g, cx - 7, 14, 5, 1, skin.d);
  rect(g, cx + 2, 14, 5, 1, skin.d);
  rect(g, cx - 4, 22, 8, 2, INK);
  plot(g, cx - 3, 21, WHITE);
  plot(g, cx + 3, 21, WHITE);
  // tusks
  rect(g, cx - 5, 20, 1, 3, WHITE);
  rect(g, cx + 4, 20, 1, 3, WHITE);
  // arms
  ball(g, cx - 16, 34, 5, 8, skin);
  ball(g, cx + 16, 32, 5, 7, skin);
  // club
  for (let i = 0; i < 20; i += 1) {
    const x = cx + 17 + Math.floor(i / 4);
    const y = 30 - i;
    rect(g, x, y, 3, 1, i < 10 ? WOOD.m : WOOD.l);
  }
  ball(g, cx + 22, 10, 5, 6, WOOD);
  for (const [x, y] of [[cx + 16, 7], [cx + 27, 9], [cx + 21, 3], [cx + 25, 15], [cx + 18, 14]]) rect(g, x, y, 2, 2, iron.h);
  // scars
  plot(g, cx - 6, 34, skin.d);
  plot(g, cx - 5, 35, skin.d);
  plot(g, cx - 4, 36, skin.d);
}

/** The coin warden: a crowned knight behind a great coin shield. */
function warden(g, steel, gold) {
  const cx = 24;
  // cape
  for (let y = 18; y < 59; y += 1) {
    const hw = 10 + Math.floor((y - 18) / 4);
    for (let x = cx - hw; x <= cx + hw; x += 1) plot(g, x, y, x < cx ? [120, 30, 44] : [84, 18, 34]);
  }
  // legs
  block(g, cx - 8, 44, 6, 14, steel);
  block(g, cx + 2, 44, 6, 14, steel);
  // body
  block(g, cx - 10, 24, 20, 21, steel);
  rect(g, cx - 10, 33, 20, 2, gold.m);
  rect(g, cx - 1, 24, 2, 21, steel.d);
  // helm
  block(g, cx - 7, 8, 14, 15, steel);
  rect(g, cx - 5, 14, 10, 2, INK);
  rect(g, cx - 4, 14, 3, 1, [255, 220, 120]);
  rect(g, cx + 1, 14, 3, 1, [255, 220, 120]);
  rect(g, cx - 1, 16, 2, 5, INK);
  // crown
  crown(g, cx, 5, 7);
  // spear
  rect(g, cx + 14, 2, 2, 56, WOOD.m);
  rect(g, cx + 14, 2, 1, 56, WOOD.l);
  for (let i = 0; i < 6; i += 1) rect(g, cx + 15 - Math.floor(i / 2), -1 + i, 1 + Math.floor(i / 2) * 2, 1, steel.h);
  // coin shield
  ball(g, cx - 9, 38, 11, 11, gold);
  ball(g, cx - 9, 38, 7, 7, { h: gold.l, l: gold.m, m: gold.m, d: gold.d });
  rect(g, cx - 11, 34, 4, 8, gold.h);
  rect(g, cx - 10, 35, 2, 6, gold.d);
}

const SHAPES = {
  slime: (g, t) => slime(g, TINTS[t[0]]),
  slimeKing: (g, t) => slime(g, TINTS[t[0]], { big: true }),
  bat: (g, t) => bat(g, TINTS[t[0]], TINTS[t[1]].l),
  skeleton: (g, t) => skeleton(g, TINTS[t[0]], TINTS[t[1]].l),
  boneKnight: (g, t) => skeleton(g, TINTS[t[0]], TINTS[t[1]].l, { knight: true }),
  lich: (g, t) => lich(g, TINTS[t[0]], TINTS[t[1]], TINTS[t[2]]),
  watcher: (g, t) => watcher(g, TINTS[t[0]], TINTS[t[1]]),
  gazer: (g, t) => gazer(g, TINTS[t[0]], TINTS[t[1]]),
  ghost: (g, t) => ghost(g, TINTS[t[0]], TINTS[t[1]].l),
  shroom: (g, t) => shroom(g, TINTS[t[0]], TINTS[t[1]]),
  golem: (g, t) => golem(g, TINTS[t[0]], TINTS[t[1]]),
  rat: (g, t) => rat(g, TINTS[t[0]], TINTS[t[1]]),
  imp: (g, t) => imp(g, TINTS[t[0]], TINTS[t[1]]),
  snake: (g, t) => snake(g, TINTS[t[0]], TINTS[t[1]]),
  brute: (g, t) => brute(g, TINTS[t[0]], TINTS[t[1]]),
  warden: (g, t) => warden(g, TINTS.ash, GOLD),
};

/** art is [shape, ...tints]. Returns null when the shape is not drawn here. */
export function creatureGrid(art) {
  const draw = art && SHAPES[art[0]];
  if (!draw) return null;
  const g = blank();
  const tints = art.slice(1).filter((t) => t !== "crown");
  draw(g, tints);
  if (art.includes("crown")) {
    // A crown sits on the creature's top edge, wherever that is.
    let top = 0;
    let left = FRAME.w;
    let right = 0;
    for (let y = 0; y < FRAME.h && !top; y += 1) for (let x = 0; x < FRAME.w; x += 1) if (g[y][x]) top = y;
    for (let y = top; y < top + 3; y += 1) for (let x = 0; x < FRAME.w; x += 1) if (g[y]?.[x]) { left = Math.min(left, x); right = Math.max(right, x); }
    const cx = Math.round((left + right) / 2);
    crown(g, cx, Math.max(4, top - 2), 5);
  }
  outline(g);
  return g;
}
