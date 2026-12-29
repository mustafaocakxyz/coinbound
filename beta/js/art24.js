/** 24x24 pixel art for relics, map stops, coins and events. Every relic has its own drawing.
 *  Pure data in, grid out: a drawing paints into a 24x24 array of [r,g,b] (or null), then gets an ink outline.
 *  Light comes from the upper left, like the fighters.
 */

export const N = 24;
export const INK = [14, 10, 16];
const W = [255, 252, 240];

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(c, k) {
  return c.map((v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))));
}
export function ramp(tint) {
  const base = hex(tint);
  return { h: shade(base, 0.5), l: shade(base, 0.18), m: base, d: shade(base, -0.38), k: shade(base, -0.62) };
}

const GOLD = ramp("#e8b23a");
const SILVER = ramp("#b4bccb");
const IRON = ramp("#7d8798");
const WOOD = ramp("#9a6436");
const BONE = ramp("#e6dcc4");
const BLOOD = ramp("#c8283a");
const LEAF = ramp("#58b850");
const FIRE = ramp("#ff7a22");
const VIOLET = ramp("#8a52c8");
const SKY = ramp("#58b8f0");
const CLOTH = ramp("#b07a48");
const STONE = ramp("#8a8c90");
const COPPER = ramp("#cc7840");

// ---------- Primitives

export function grid() {
  return Array.from({ length: N }, () => Array(N).fill(null));
}
function p(g, x, y, c) {
  x = Math.round(x);
  y = Math.round(y);
  if (c && x >= 0 && y >= 0 && x < N && y < N) g[y][x] = c;
}
function rect(g, x, y, w, h, c) {
  for (let yy = y; yy < y + h; yy += 1) for (let xx = x; xx < x + w; xx += 1) p(g, xx, yy, c);
}
/** A box with a lit top-left edge and a dark bottom-right edge. */
function box(g, x, y, w, h, R) {
  rect(g, x, y, w, h, R.m);
  rect(g, x, y, w, 1, R.h);
  rect(g, x, y, 1, h, R.l);
  rect(g, x, y + h - 1, w, 1, R.d);
  rect(g, x + w - 1, y, 1, h, R.d);
}
function line(g, x0, y0, x1, y1, c, w = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    for (let a = 0; a < w; a += 1) for (let b = 0; b < w; b += 1) p(g, x + a, y + b, c);
  }
}
function tone(R, t) {
  return t > 0.42 ? R.h : t > 0.12 ? R.l : t > -0.22 ? R.m : t > -0.55 ? R.d : R.k || R.d;
}
function ell(g, cx, cy, rx, ry, R, flat = null) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1.02) p(g, x, y, flat || tone(R, -(dx * 0.8 + dy) * 0.62));
    }
}
function disc(g, cx, cy, r, R, flat) {
  ell(g, cx, cy, r, r, R, flat);
}
function ring(g, cx, cy, r, c, t = 1) {
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r + 0.45 && d >= r - t + 0.55) p(g, x, y, c);
    }
}
function poly(g, pts, R, flat = null) {
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y += 1)
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x += 1) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > y + 0.01 !== yj > y + 0.01 && x + 0.01 < ((xj - xi) * (y + 0.01 - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (!inside) continue;
      const tx = (x - x0) / Math.max(1, x1 - x0) - 0.5;
      const ty = (y - y0) / Math.max(1, y1 - y0) - 0.5;
      p(g, x, y, flat || tone(R, -(tx * 0.9 + ty) * 0.9));
    }
}
function spark(g, x, y, c = W) {
  p(g, x, y, c);
  p(g, x - 1, y, shade(c, -0.2));
  p(g, x + 1, y, shade(c, -0.2));
  p(g, x, y - 1, shade(c, -0.2));
  p(g, x, y + 1, shade(c, -0.2));
}
function coinFace(g, cx, cy, r, R) {
  disc(g, cx, cy, r, R);
  ring(g, cx, cy, r - 1.4, R.d);
  p(g, cx - r + 2, cy - 2, R.h);
}
function heartShape(g, cx, cy, s, R) {
  ell(g, cx - s * 0.5, cy - s * 0.25, s * 0.55, s * 0.5, R);
  ell(g, cx + s * 0.5, cy - s * 0.25, s * 0.55, s * 0.5, R);
  poly(g, [[cx - s * 1.05, cy - s * 0.1], [cx + s * 1.05, cy - s * 0.1], [cx, cy + s]], R);
}
function chainLink(g, cx, cy, rx, ry, c, c2) {
  for (let a = 0; a < 80; a += 1) {
    const t = (a / 80) * Math.PI * 2;
    p(g, cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, Math.sin(t) < 0 ? c : c2);
  }
}
function flame(g, cx, by, h, w, R = FIRE) {
  // A tongue of fire: widest a third of the way up, leaning and narrowing to a flicking tip.
  for (let y = 0; y < h; y += 1) {
    const k = y / h;
    const half = w * (k < 0.3 ? 0.75 + k * 0.85 : Math.pow(1 - k, 0.9) * 1.45);
    const lean = Math.sin(k * 3.2) * k * 1.6;
    for (let x = Math.floor(cx + lean - half); x <= Math.ceil(cx + lean + half); x += 1) {
      const d = Math.abs(x - cx - lean) / Math.max(0.6, half);
      const c = d < 0.35 && k < 0.55 ? [255, 246, 190] : d < 0.65 && k < 0.8 ? R.h : k > 0.85 ? R.d : R.m;
      p(g, x, by - y, c);
    }
  }
}
function drop(g, x, y, R) {
  p(g, x, y, R.l);
  rect(g, x - 1, y + 1, 3, 2, R.m);
  p(g, x - 1, y + 1, R.h);
  p(g, x, y + 3, R.d);
}
function potion(g, R, cx = 12, glassTint = null) {
  rect(g, cx - 2, 3, 5, 2, WOOD.m);
  rect(g, cx - 2, 3, 5, 1, WOOD.h);
  rect(g, cx - 1, 5, 3, 4, glassTint || [200, 230, 240]);
  p(g, cx - 1, 5, W);
  disc(g, cx, 14, 6.5, R);
  for (let x = cx - 5; x <= cx + 5; x += 1) for (let y = 9; y <= 12; y += 1) if (g[y][x] && y < 11) g[y][x] = shade(glassTint || [200, 230, 240], -0.15);
  p(g, cx - 3, 11, W);
  p(g, cx - 4, 12, W);
  p(g, cx - 3, 13, shade(W, -0.2));
}
function sack(g, R, cx = 12) {
  ell(g, cx, 15, 7.5, 6.5, R);
  poly(g, [[cx - 3, 7], [cx + 3, 7], [cx + 4, 10], [cx - 4, 10]], R);
  rect(g, cx - 4, 8, 9, 2, R.d);
  rect(g, cx - 4, 8, 9, 1, shade(R.d, 0.15));
}
function skull(g, cx, cy, R = BONE, eye = INK) {
  ell(g, cx, cy, 6, 5.5, R);
  rect(g, cx - 3, cy + 4, 7, 3, R.m);
  rect(g, cx - 3, cy + 6, 7, 1, R.d);
  rect(g, cx - 4, cy - 1, 3, 3, eye);
  rect(g, cx + 2, cy - 1, 3, 3, eye);
  p(g, cx, cy + 3, INK);
  p(g, cx - 1, cy + 6, INK);
  p(g, cx + 1, cy + 6, INK);
}

export function outline(g) {
  const add = [];
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      if (g[y][x]) continue;
      if ([[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dy, dx]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== INK)) add.push([x, y]);
    }
  for (const [x, y] of add) g[y][x] = INK;
}

// ---------- Relics

const RELIC = {
  bloodRosary(g) {
    for (let i = 0; i < 9; i += 1) {
      const t = Math.PI * (0.05 + i * 0.11);
      disc(g, 12 + Math.cos(t) * 8, 4 + Math.sin(t) * 7, 1.4, BLOOD);
    }
    rect(g, 11, 12, 2, 10, GOLD.m);
    rect(g, 8, 15, 8, 2, GOLD.m);
    rect(g, 11, 12, 1, 10, GOLD.h);
    rect(g, 8, 15, 8, 1, GOLD.h);
    p(g, 12, 16, BLOOD.l);
  },
  rustyHook(g) {
    const R = ramp("#b5653c");
    ring(g, 12, 3, 2, IRON.l, 1);
    rect(g, 13, 5, 3, 10, R.m);
    rect(g, 13, 5, 1, 10, R.l);
    for (let a = 0; a <= 20; a += 1) {
      const t = (a / 20) * Math.PI;
      const x = 10 + Math.cos(t) * 4.5;
      const y = 15 + Math.sin(t) * 4.5;
      rect(g, x, y, 2, 2, a < 6 ? R.d : R.m);
    }
    poly(g, [[4, 12], [7, 14], [5, 17]], R);
    p(g, 14, 9, ramp("#7a3a22").m);
    p(g, 9, 19, ramp("#7a3a22").m);
    p(g, 14, 6, R.h);
  },
  warHorn(g) {
    // A curved horn: narrow mouthpiece low left, wide bell up right.
    for (let i = 0; i <= 18; i += 1) {
      const t = i / 18;
      const cx = 3 + t * 15;
      const cy = 18 - Math.sin(t * 2.4) * 9 + t * 2;
      const r = 1 + t * 3.6;
      ell(g, cx, cy, r * 0.75, r, BONE);
    }
    ell(g, 19, 10.5, 2.2, 4.6, BONE);
    ell(g, 19.5, 10.5, 1.3, 3.4, ramp("#3a2818"));
    for (const t of [0.35, 0.65]) {
      const cx = 3 + t * 15;
      const cy = 18 - Math.sin(t * 2.4) * 9 + t * 2;
      const r = 1 + t * 3.6;
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y += 1) for (const dx of [0, 1]) if (g[y]?.[Math.round(cx) + dx]) p(g, Math.round(cx) + dx, y, y < cy ? GOLD.h : GOLD.m);
    }
    rect(g, 2, 17, 3, 3, GOLD.m);
    line(g, 6, 20, 16, 15, CLOTH.d);
  },

  barbedPauldron(g) {
    const R = ramp("#8f9db5");
    ell(g, 12, 15, 9, 6.5, R);
    rect(g, 3, 15, 19, 6, null);
    ell(g, 12, 15, 9, 6.5, R);
    for (let x = 3; x <= 21; x += 1) for (let y = 16; y < 24; y += 1) g[y][x] = null;
    rect(g, 3, 15, 19, 2, R.d);
    for (const [x, h] of [[6, 5], [12, 7], [18, 5]]) poly(g, [[x - 1.5, 10], [x + 1.5, 10], [x, 10 - h]], SILVER);
    for (const x of [6, 10, 14, 18]) p(g, x, 13, SILVER.h);
    rect(g, 4, 18, 17, 2, ramp("#6a4a30").m);
  },
  emberShard(g) {
    poly(g, [[12, 1], [17, 9], [14, 21], [9, 21], [7, 9]], FIRE);
    poly(g, [[5, 10], [8, 14], [7, 21], [4, 20], [3, 14]], ramp("#e05a20"));
    poly(g, [[18, 11], [21, 15], [19, 21], [16, 20]], ramp("#e05a20"));
    line(g, 12, 3, 12, 19, [255, 230, 150]);
    p(g, 11, 6, W);
    spark(g, 20, 5, [255, 230, 150]);
    p(g, 4, 6, [255, 200, 90]);
  },
  mossCharm(g) {
    line(g, 6, 1, 12, 6, CLOTH.d);
    line(g, 18, 1, 12, 6, CLOTH.d);
    disc(g, 12, 14, 8, WOOD);
    disc(g, 12, 14, 6, ramp("#6b4426"));
    poly(g, [[12, 8], [17, 13], [12, 20], [7, 13]], LEAF);
    line(g, 12, 9, 12, 19, LEAF.d);
    p(g, 10, 11, LEAF.h);
    for (const [x, y] of [[5, 15], [18, 17], [7, 19]]) p(g, x, y, LEAF.l);
  },
  thornBrooch(g) {
    disc(g, 12, 12, 9, GOLD);
    disc(g, 12, 12, 7, ramp("#2a4028"));
    ring(g, 12, 12, 5, LEAF.m, 2);
    for (let a = 0; a < 8; a += 1) {
      const t = (a / 8) * Math.PI * 2;
      p(g, 12 + Math.cos(t) * 6.5, 12 + Math.sin(t) * 6.5, LEAF.h);
    }
    disc(g, 12, 12, 1.8, BLOOD);
    p(g, 11, 11, W);
  },
  ironRivets(g) {
    box(g, 3, 4, 18, 16, IRON);
    rect(g, 4, 11, 16, 1, IRON.d);
    for (const [x, y] of [[6, 7], [17, 7], [6, 16], [17, 16], [11, 7], [11, 16]]) {
      disc(g, x + 0.5, y + 0.5, 1.6, SILVER);
      p(g, x, y, W);
    }
  },
  herbSash(g) {
    const S2 = ramp("#4f8a46");
    line(g, 0, 4, 23, 17, S2.m, 4);
    line(g, 0, 4, 23, 17, S2.h, 1);
    box(g, 7, 10, 9, 9, CLOTH);
    rect(g, 7, 10, 9, 3, CLOTH.d);
    rect(g, 11, 12, 2, 2, GOLD.m);
    poly(g, [[9, 10], [7, 3], [11, 9]], LEAF);
    poly(g, [[12, 10], [14, 2], [14, 10]], ramp("#88d060"));
    poly(g, [[14, 10], [19, 5], [15, 11]], LEAF);
    line(g, 9, 9, 8, 4, LEAF.d);
  },

  toadGland(g) {
    const R = ramp("#76b03a");
    ell(g, 12, 15, 9, 6.5, R);
    disc(g, 7, 9, 3, R);
    disc(g, 17, 9, 3, R);
    disc(g, 7, 9, 1.5, [250, 220, 90]);
    disc(g, 17, 9, 1.5, [250, 220, 90]);
    rect(g, 7, 9, 1, 2, INK);
    rect(g, 17, 9, 1, 2, INK);
    line(g, 8, 16, 16, 16, R.k);
    for (const [x, y] of [[5, 14], [18, 13], [10, 19], [15, 20], [12, 12]]) p(g, x, y, R.d);
    ell(g, 12, 19, 4, 1.5, ramp("#d8e08a"));
  },
  hawkFeather(g) {
    const R = ramp("#c8924a");
    for (let i = 0; i < 18; i += 1) {
      const x = 4 + i * 0.95;
      const y = 20 - i * 0.95;
      const w = Math.sin(((i + 1) / 19) * Math.PI) * 4.8;
      for (let k = 0.5; k <= w; k += 0.5) {
        const band = i % 5 === 2;
        p(g, x - k * 0.7, y - k * 0.7, band ? R.k : k > w - 1 ? R.h : R.l);
        p(g, x + k * 0.7, y + k * 0.7, band ? R.k : k > w - 1 ? R.d : R.m);
      }
    }
    line(g, 2, 22, 21, 3, BONE.h);
    line(g, 2, 22, 4, 20, BONE.d);
  },

  viperTooth(g) {
    poly(g, [[6, 2], [16, 2], [15, 9], [11, 19], [8, 11]], BONE);
    line(g, 7, 3, 9, 11, BONE.h);
    rect(g, 6, 2, 10, 2, ramp("#7a5a42").m);
    drop(g, 11, 19, ramp("#7ccf54"));
    p(g, 12, 13, ramp("#7ccf54").m);
    p(g, 11, 15, ramp("#7ccf54").l);
  },
  luckyPenny(g) {
    coinFace(g, 12, 12, 9, COPPER);
    const L = LEAF;
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) disc(g, 12 + dx, 11 + dy, 1.8, L);
    line(g, 12, 13, 14, 18, L.d);
    p(g, 10, 9, L.h);
  },
  travelPack(g) {
    ell(g, 12, 4.5, 7, 2.3, ramp("#8a6a9a"));
    box(g, 5, 6, 14, 16, CLOTH);
    rect(g, 5, 6, 14, 6, CLOTH.l);
    rect(g, 5, 11, 14, 1, CLOTH.d);
    box(g, 9, 14, 6, 5, ramp("#8a5a32"));
    rect(g, 11, 10, 2, 3, GOLD.m);
    rect(g, 7, 6, 1, 15, ramp("#5a3a22").m);
    rect(g, 16, 6, 1, 15, ramp("#5a3a22").m);
  },
  oldMap(g) {
    const R = ramp("#dcc48a");
    box(g, 3, 5, 18, 14, R);
    ell(g, 3, 12, 1.6, 7, R);
    ell(g, 21, 12, 1.6, 7, R);
    for (const [x, y] of [[6, 15], [8, 14], [10, 13], [12, 12], [14, 11]]) p(g, x, y, BLOOD.d);
    line(g, 15, 8, 18, 11, BLOOD.m);
    line(g, 18, 8, 15, 11, BLOOD.m);
    p(g, 6, 8, ramp("#58a0c8").m);
    p(g, 7, 8, ramp("#58a0c8").m);
    p(g, 6, 9, ramp("#58a0c8").m);
    p(g, 9, 17, R.d);
  },
  vampireFang(g) {
    poly(g, [[2, 3], [22, 3], [22, 7], [2, 7]], ramp("#a02838"));
    rect(g, 2, 3, 20, 1, ramp("#a02838").h);
    poly(g, [[5, 7], [10, 7], [7.5, 19]], BONE);
    poly(g, [[14, 7], [19, 7], [16.5, 19]], BONE);
    line(g, 6, 8, 7, 15, BONE.h);
    line(g, 15, 8, 16, 15, BONE.h);
    drop(g, 8, 19, BLOOD);
    drop(g, 17, 19, BLOOD);
  },
  openWound(g) {
    const R = BLOOD;
    poly(g, [[3, 18], [8, 12], [11, 13], [16, 6], [21, 4], [17, 10], [13, 15], [9, 15], [5, 20]], R);
    line(g, 6, 16, 18, 6, ramp("#ff8a8a").m);
    for (const [x, y] of [[7, 20], [12, 18], [18, 13]]) drop(g, x, y, R);
  },
  killersEye(g) {
    ell(g, 12, 12, 10, 6, BONE);
    disc(g, 12, 12, 4.5, ramp("#d8382a"));
    rect(g, 12, 8, 1, 9, INK);
    p(g, 10, 10, W);
    for (const [x, y] of [[4, 11], [5, 13], [19, 10], [20, 13]]) p(g, x, y, BLOOD.m);
    line(g, 12, 1, 12, 4, GOLD.m);
    line(g, 12, 20, 12, 23, GOLD.m);
    line(g, 0, 12, 1, 12, GOLD.m);
    line(g, 22, 12, 23, 12, GOLD.m);
  },
  mirrorMail(g) {
    const R = ramp("#c0d4ec");
    poly(g, [[6, 3], [18, 3], [22, 9], [19, 11], [18, 21], [6, 21], [5, 11], [2, 9]], R);
    for (let y = 5; y < 21; y += 2) for (let x = 5 + (y % 4 === 1 ? 1 : 0); x < 19; x += 2) if (g[y][x]) p(g, x, y, R.d);
    rect(g, 9, 3, 6, 2, ramp("#3a4458").m);
    line(g, 8, 7, 14, 17, W);
    line(g, 9, 7, 15, 17, R.h);
  },
  emberCrown(g) {
    box(g, 3, 14, 18, 7, GOLD);
    for (const x of [5, 12, 19]) flame(g, x, 14, 11, 2.6);
    flame(g, 8.5, 14, 7, 2);
    flame(g, 15.5, 14, 7, 2);
    rect(g, 3, 14, 18, 1, GOLD.h);
    for (const [x, c] of [[6, [90, 170, 240]], [12, BLOOD.m], [18, [90, 170, 240]]]) rect(g, x - 1, 16, 2, 2, c);
  },
  sunIdol(g) {
    for (let a = 0; a < 12; a += 1) {
      const t = (a / 12) * Math.PI * 2;
      line(g, 12 + Math.cos(t) * 6, 12 + Math.sin(t) * 6, 12 + Math.cos(t) * 11, 12 + Math.sin(t) * 11, a % 2 ? GOLD.l : GOLD.d);
    }
    disc(g, 12, 12, 6.5, ramp("#ffd45a"));
    rect(g, 9, 10, 2, 2, INK);
    rect(g, 14, 10, 2, 2, INK);
    line(g, 10, 15, 14, 15, ramp("#a8600e").m);
    p(g, 9, 9, W);
  },
  mirrorBastion(g) {
    poly(g, [[4, 2], [20, 2], [20, 14], [12, 22], [4, 14]], SILVER);
    poly(g, [[6, 4], [18, 4], [18, 13], [12, 19], [6, 13]], ramp("#8ad8e8"));
    line(g, 8, 6, 15, 13, W);
    line(g, 8, 9, 12, 13, ramp("#d8f8ff").m);
    rect(g, 11, 2, 2, 2, GOLD.m);
  },
  bastionCore(g) {
    poly(g, [[12, 1], [21, 6], [21, 17], [12, 22], [3, 17], [3, 6]], IRON);
    poly(g, [[12, 5], [17, 8], [17, 15], [12, 18], [7, 15], [7, 8]], ramp("#5a9ae8"));
    disc(g, 12, 11.5, 2.6, ramp("#c8ecff"));
    p(g, 11, 10, W);
    for (const [x, y] of [[12, 3], [19, 7], [19, 16], [12, 20], [5, 16], [5, 7]]) p(g, x, y, SILVER.h);
  },
  aegis(g) {
    disc(g, 12, 12, 10, GOLD);
    ring(g, 12, 12, 8, GOLD.d);
    const st = [];
    for (let i = 0; i < 10; i += 1) {
      const t = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 2.8 : 6.5;
      st.push([12 + Math.cos(t) * r, 12 + Math.sin(t) * r]);
    }
    poly(g, st, ramp("#fff2c0"));
    p(g, 7, 6, W);
  },
  toxicHide(g) {
    const R = ramp("#5ca83a");
    poly(g, [[3, 5], [10, 3], [20, 4], [21, 13], [18, 20], [7, 21], [2, 14]], R);
    for (let y = 6; y < 20; y += 3) for (let x = 5 + (y % 2) * 1; x < 20; x += 4) {
      p(g, x, y, R.d);
      p(g, x + 1, y, R.d);
      p(g, x, y - 1, R.h);
    }
    drop(g, 9, 19, ramp("#b8f070"));
    drop(g, 16, 18, ramp("#b8f070"));
  },
  deadeyeScope(g) {
    ring(g, 12, 12, 10, GOLD.m, 2);
    ring(g, 12, 12, 8, GOLD.d);
    disc(g, 12, 12, 7, ramp("#2a3448"), ramp("#2a3448").m);
    line(g, 12, 3, 12, 21, BLOOD.l);
    line(g, 3, 12, 21, 12, BLOOD.l);
    ring(g, 12, 12, 3, BLOOD.m);
    p(g, 12, 12, W);
    p(g, 7, 7, ramp("#6a84b8").m);
    p(g, 8, 6, ramp("#6a84b8").m);
  },
  blackVial(g) {
    potion(g, ramp("#4a2c6a"), 12, [130, 100, 160]);
    const B = [236, 228, 246];
    rect(g, 10, 13, 5, 3, B);
    rect(g, 11, 16, 3, 2, B);
    p(g, 11, 14, INK);
    p(g, 13, 14, INK);
    p(g, 12, 17, INK);
  },
  oracleLens(g) {
    rect(g, 7, 19, 10, 3, WOOD.m);
    rect(g, 7, 19, 10, 1, WOOD.h);
    rect(g, 9, 17, 6, 2, GOLD.m);
    disc(g, 12, 10, 7.5, ramp("#7ab8f0"));
    ell(g, 12, 10, 4, 2.4, ramp("#eaf6ff"));
    disc(g, 12, 10, 1.8, ramp("#2a4a8a"));
    p(g, 8, 6, W);
    p(g, 9, 5, W);
  },
  loadedThumb(g) {
    const R = ramp("#e0aa80");
    box(g, 6, 13, 10, 9, R);
    poly(g, [[13, 13], [16, 6], [19, 7], [17, 14]], R);
    rect(g, 7, 15, 8, 1, R.d);
    rect(g, 7, 18, 8, 1, R.d);
    coinFace(g, 17, 4, 3.4, GOLD);
    for (const [x, y] of [[12, 3], [21, 9], [11, 6]]) p(g, x, y, GOLD.h);
  },
  keepsakeClasp(g) {
    line(g, 4, 1, 12, 7, GOLD.d);
    line(g, 20, 1, 12, 7, GOLD.d);
    ell(g, 12, 14, 7.5, 8, GOLD);
    ell(g, 12, 14, 5, 5.5, ramp("#a8202e"));
    heartShape(g, 12, 14, 2.2, ramp("#ff8a9a"));
    rect(g, 11, 6, 3, 2, GOLD.h);
  },
  secondWind(g) {
    const Wg = ramp("#e8f4ff");
    poly(g, [[9, 10], [1, 5], [2, 10], [0, 13], [4, 15], [9, 14]], Wg);
    poly(g, [[15, 10], [23, 5], [22, 10], [24, 13], [20, 15], [15, 14]], Wg);
    for (const x of [3, 5, 19, 21]) p(g, x, 12, Wg.d);
    heartShape(g, 12, 12, 4.4, ramp("#ff7a8a"));
    p(g, 9, 9, W);
  },
  leechCharm(g) {
    const R = ramp("#8a2a44");
    line(g, 3, 1, 9, 5, CLOTH.d);
    for (let i = 0; i < 8; i += 1) {
      const x = 7 + i * 1.6;
      const y = 7 + Math.sin(i * 0.9) * 3 + i * 1.2;
      disc(g, x, y, 2.7 - Math.abs(i - 3.5) * 0.18, R);
      p(g, x - 1, y - 1, R.h);
    }
    disc(g, 6.5, 6.5, 2, ramp("#c84a6a"));
    p(g, 6, 6, INK);
  },
  luckyCoin(g) {
    coinFace(g, 12, 12, 10, GOLD);
    const st = [];
    for (let i = 0; i < 10; i += 1) {
      const t = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 2.4 : 5.5;
      st.push([12 + Math.cos(t) * r, 12.5 + Math.sin(t) * r]);
    }
    poly(g, st, ramp("#fff0a8"));
    spark(g, 19, 4);
  },
  longMemory(g) {
    const R = ramp("#c0a0e0");
    rect(g, 4, 2, 16, 3, WOOD.m);
    rect(g, 4, 19, 16, 3, WOOD.m);
    rect(g, 4, 2, 16, 1, WOOD.h);
    poly(g, [[6, 5], [18, 5], [13, 12], [11, 12]], ramp("#dcecf8"));
    poly(g, [[11, 12], [13, 12], [18, 19], [6, 19]], ramp("#dcecf8"));
    poly(g, [[8, 7], [16, 7], [12, 11]], R);
    poly(g, [[12, 15], [16, 19], [8, 19]], R);
    line(g, 12, 12, 12, 16, R.l);
    rect(g, 5, 5, 1, 14, WOOD.d);
    rect(g, 18, 5, 1, 14, WOOD.d);
  },
  coalHeart(g) {
    const R = ramp("#3a3438");
    poly(g, [[4, 9], [8, 3], [16, 3], [21, 8], [19, 18], [12, 22], [5, 17]], R);
    heartShape(g, 12, 12, 3.4, ramp("#ff6a2a"));
    line(g, 5, 9, 8, 11, ramp("#ff9a4a").m);
    line(g, 17, 6, 19, 9, ramp("#ff9a4a").m);
    p(g, 10, 10, [255, 236, 160]);
    p(g, 8, 5, R.h);
  },
  spikedCollar(g) {
    ring(g, 12, 12, 7.5, ramp("#6a4430").m, 3);
    ring(g, 12, 12, 7.5, ramp("#6a4430").h, 1);
    for (let a = 0; a < 8; a += 1) {
      const t = (a / 8) * Math.PI * 2;
      const x = 12 + Math.cos(t) * 9.5;
      const y = 12 + Math.sin(t) * 9.5;
      poly(g, [[x - Math.sin(t) * 1.6 - Math.cos(t) * 1.5, y + Math.cos(t) * 1.6 - Math.sin(t) * 1.5], [x - Math.cos(t) * 1.5 + Math.sin(t) * 1.6, y - Math.sin(t) * 1.5 - Math.cos(t) * 1.6], [x + Math.cos(t) * 1.8, y + Math.sin(t) * 1.8]], SILVER);
    }
    box(g, 10, 18, 5, 4, GOLD);
  },
  bloodChalice(g) {
    poly(g, [[4, 3], [20, 3], [17, 11], [7, 11]], GOLD);
    ell(g, 12, 3.5, 8, 1.6, BLOOD);
    rect(g, 11, 11, 3, 6, GOLD.m);
    rect(g, 11, 11, 1, 6, GOLD.h);
    ell(g, 12, 19, 6, 2.2, GOLD);
    drop(g, 5, 5, BLOOD);
    drop(g, 19, 6, BLOOD);
    p(g, 6, 5, GOLD.h);
    rect(g, 11, 6, 3, 2, ramp("#3a8ae0").m);
  },
  spyglass(g) {
    const B = ramp("#c8a050");
    line(g, 2, 17, 8, 13, B.d, 3);
    line(g, 7, 13, 14, 9, B.m, 4);
    line(g, 13, 8, 20, 4, B.l, 5);
    for (const [x, y] of [[8, 12], [14, 8]]) rect(g, x, y, 2, 5, GOLD.h);
    disc(g, 21, 5.5, 2.3, ramp("#a8e0ff"));
    p(g, 21, 4, W);
  },
  // ---- 1.1 rares
  lodestone(g) {
    const R = ramp("#d83a3a");
    for (let a = 0; a <= 24; a += 1) {
      const t = Math.PI + (a / 24) * Math.PI;
      rect(g, 12 + Math.cos(t) * 7 - 1.5, 12 + Math.sin(t) * 7 - 1.5, 4, 4, a % 24 < 3 || a > 21 ? R.m : R.m);
    }
    for (let y = 2; y < 12; y += 1) for (let x = 0; x < N; x += 1) if (g[y][x] && y < 9) g[y][x] = shade(R.m, (12 - y) * 0.03);
    rect(g, 3, 12, 4, 8, R.m);
    rect(g, 17, 12, 4, 8, R.m);
    rect(g, 3, 17, 4, 4, SILVER.l);
    rect(g, 17, 17, 4, 4, SILVER.l);
    rect(g, 3, 12, 1, 8, R.h);
    p(g, 4, 18, W);
    p(g, 18, 18, W);
    p(g, 8, 4, R.h);
  },
  moonstone(g) {
    const R = ramp("#9ab4ff");
    disc(g, 12, 12, 9.5, R);
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (Math.hypot(x - 16, y - 9) < 7.6) g[y][x] = null;
    p(g, 7, 9, W);
    p(g, 6, 12, R.h);
    spark(g, 18, 16, ramp("#e0ecff").m);
    p(g, 20, 4, R.h);
  },
  rewindWatch(g) {
    ring(g, 12, 3, 2, GOLD.m);
    disc(g, 12, 13, 9, GOLD);
    disc(g, 12, 13, 7, ramp("#f4ecd8"));
    line(g, 12, 13, 12, 8, INK);
    line(g, 12, 13, 8, 13, INK);
    for (let a = 0; a < 12; a += 1) {
      const t = (a / 12) * Math.PI * 2;
      p(g, 12 + Math.cos(t) * 6, 13 + Math.sin(t) * 6, a % 3 ? GOLD.d : INK);
    }
    for (let a = 0; a < 14; a += 1) {
      const t = -Math.PI * 0.2 - (a / 14) * Math.PI * 1.1;
      p(g, 12 + Math.cos(t) * 4, 13 + Math.sin(t) * 4, BLOOD.m);
    }
    poly(g, [[14, 9], [17, 9.5], [15, 12]], BLOOD);
  },
  echoBell(g) {
    const R = ramp("#8ad0b8");
    poly(g, [[8, 5], [16, 5], [17, 13], [20, 17], [4, 17], [7, 13]], R);
    ell(g, 12, 5, 4, 2.2, R);
    rect(g, 4, 17, 16, 2, R.d);
    disc(g, 12, 20, 1.8, GOLD);
    rect(g, 11, 1, 2, 2, GOLD.m);
    line(g, 1, 8, 1, 14, R.h);
    line(g, 22, 8, 22, 14, R.h);
    p(g, 9, 8, W);
  },
  chainRing(g) {
    chainLink(g, 6, 12, 4.5, 3, SILVER.h, SILVER.d);
    chainLink(g, 12, 12, 3, 4.5, SILVER.l, IRON.d);
    chainLink(g, 18, 12, 4.5, 3, SILVER.h, SILVER.d);
    chainLink(g, 6, 12, 3.5, 2, SILVER.m, SILVER.m);
    chainLink(g, 18, 12, 3.5, 2, SILVER.m, SILVER.m);
    chainLink(g, 12, 12, 2, 3.5, SILVER.m, SILVER.m);
    spark(g, 19, 5);
  },
  tidalCharm(g) {
    const R = ramp("#3aa8e0");
    for (let x = 0; x < 24; x += 1) {
      const top = 15 + Math.sin(x * 0.55) * 1.6;
      for (let y = Math.floor(top); y < 22; y += 1) p(g, x, y, y < top + 2 ? R.l : y < 18 ? R.m : R.d);
    }
    // The curl: a thick crest that breaks over itself.
    for (let a = 0; a <= 26; a += 1) {
      const t = Math.PI * 1.05 + (a / 26) * Math.PI * 1.35;
      const r = 6 - a * 0.12;
      rect(g, 12 + Math.cos(t) * r, 11 + Math.sin(t) * r, 3, 3, a > 20 ? R.h : R.m);
    }
    for (let a = 16; a <= 26; a += 1) {
      const t = Math.PI * 1.05 + (a / 26) * Math.PI * 1.35;
      p(g, 12 + Math.cos(t) * (6 - a * 0.12), 11 + Math.sin(t) * (6 - a * 0.12), W);
    }
    for (const x of [3, 19, 22]) p(g, x, 15 + Math.sin(x * 0.55) * 1.6, W);
  },

  patientPurse(g) {
    const R = ramp("#e89ab0");
    ell(g, 12, 14, 8.5, 6.5, R);
    disc(g, 19, 13, 3, R);
    rect(g, 6, 19, 3, 3, R.d);
    rect(g, 15, 19, 3, 3, R.d);
    poly(g, [[7, 9], [9, 5], [10, 9]], R);
    rect(g, 10, 7, 5, 1, INK);
    p(g, 16, 12, INK);
    rect(g, 20, 12, 1, 2, R.k);
    coinFace(g, 12.5, 4, 2.6, GOLD);
    p(g, 8, 12, R.h);
  },
  grandFinale(g) {
    for (let a = 0; a < 16; a += 1) {
      const t = (a / 16) * Math.PI * 2;
      line(g, 12 + Math.cos(t) * 8, 12 + Math.sin(t) * 8, 12 + Math.cos(t) * 11.5, 12 + Math.sin(t) * 11.5, a % 2 ? FIRE.m : GOLD.h);
    }
    const st = [];
    for (let i = 0; i < 10; i += 1) {
      const t = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 3.4 : 8.5;
      st.push([12 + Math.cos(t) * r, 12.5 + Math.sin(t) * r]);
    }
    poly(g, st, ramp("#ffd45a"));
    rect(g, 11, 11, 3, 3, [255, 248, 210]);
    p(g, 12, 12, W);
  },
  crackedMirror(g) {
    rect(g, 11, 16, 3, 7, WOOD.m);
    rect(g, 11, 16, 1, 7, WOOD.h);
    ell(g, 12, 9.5, 8, 8.5, ramp("#b08ae0"));
    ell(g, 12, 9.5, 6, 6.5, ramp("#e0d4ff"));
    line(g, 9, 4, 12, 9, INK);
    line(g, 12, 9, 10, 15, INK);
    line(g, 12, 9, 17, 11, INK);
    line(g, 12, 9, 15, 5, INK);
    p(g, 8, 7, W);
  },
  ascendantSigil(g) {
    const R = ramp("#ff7ac0");
    ring(g, 12, 12, 10, R.m, 2);
    ring(g, 12, 12, 7, R.d);
    poly(g, [[12, 4], [18, 11], [14.5, 11], [14.5, 19], [9.5, 19], [9.5, 11], [6, 11]], ramp("#ffd0ea"));
    for (let a = 0; a < 6; a += 1) {
      const t = (a / 6) * Math.PI * 2 + 0.5;
      p(g, 12 + Math.cos(t) * 10, 12 + Math.sin(t) * 10, W);
    }
  },
  goldTooth(g) {
    poly(g, [[5, 5], [9, 3], [12, 5], [15, 3], [19, 5], [19, 12], [17, 21], [14, 21], [12, 14], [10, 21], [7, 21], [5, 12]], GOLD);
    line(g, 7, 6, 8, 12, GOLD.h);
    spark(g, 17, 7);
    p(g, 12, 7, GOLD.d);
  },
  heavyIdol(g) {
    const R = ramp("#9a8a5a");
    box(g, 6, 3, 12, 9, R);
    box(g, 4, 11, 16, 10, R);
    rect(g, 8, 6, 3, 2, INK);
    rect(g, 13, 6, 3, 2, INK);
    p(g, 9, 6, ramp("#ffd45a").m);
    p(g, 14, 6, ramp("#ffd45a").m);
    rect(g, 10, 9, 4, 1, R.k);
    rect(g, 8, 14, 8, 2, GOLD.m);
    rect(g, 3, 21, 18, 2, R.d);
  },
  // ---- Commons
  whetstone(g) {
    poly(g, [[2, 15], [16, 8], [22, 11], [8, 19]], STONE);
    line(g, 3, 15, 16, 9, STONE.h);
    line(g, 9, 13, 15, 10, W);
    for (const [x, y] of [[18, 5], [20, 3], [16, 4]]) spark(g, x, y, [255, 230, 150]);
    drop(g, 7, 18, ramp("#58a8e0"));
  },
  emberRing(g) {
    ring(g, 12, 14, 7, GOLD.m, 3);
    ring(g, 12, 14, 7, GOLD.h, 1);
    for (let y = 15; y < 24; y += 1) for (let x = 0; x < N; x += 1) if (g[y][x] && Math.hypot(x - 12, y - 14) > 6) g[y][x] = GOLD.d;
    flame(g, 12, 8, 8, 3);
    box(g, 10, 6, 5, 3, GOLD);
  },
  herbPouch(g) {
    sack(g, ramp("#6aa04a"));
    poly(g, [[10, 8], [7, 1], [12, 6]], LEAF);
    poly(g, [[13, 8], [17, 1], [15, 8]], ramp("#88d060"));
    line(g, 12, 8, 12, 3, LEAF.d);
    for (const [x, y] of [[9, 15], [14, 17], [16, 13]]) p(g, x, y, ramp("#6aa04a").h);
  },
  dewVial(g) {
    potion(g, ramp("#5ac0e8"), 12);
    drop(g, 12, 13, ramp("#e0f8ff"));
  },
  barbedEdge(g) {
    poly(g, [[4, 20], [17, 7], [21, 3], [19, 9]], SILVER);
    for (const k of [0, 1, 2, 3]) poly(g, [[8 + k * 3, 16 - k * 3], [10 + k * 3, 17 - k * 3], [9 + k * 3, 19 - k * 3]], SILVER);
    line(g, 6, 18, 19, 5, W);
    line(g, 2, 17, 7, 22, GOLD.m, 2);
    line(g, 1, 23, 4, 20, WOOD.m, 2);
    line(g, 12, 12, 16, 8, BLOOD.m);
    drop(g, 15, 13, BLOOD);
  },
  ironPlate(g) {
    poly(g, [[4, 3], [9, 5], [15, 5], [20, 3], [21, 12], [18, 21], [6, 21], [3, 12]], IRON);
    line(g, 12, 6, 12, 20, IRON.d);
    line(g, 8, 8, 10, 14, IRON.h);
    rect(g, 6, 15, 12, 1, IRON.d);
    for (const x of [6, 17]) p(g, x, 6, SILVER.h);
  },
  venomSac(g) {
    const R = ramp("#8acb3a");
    ell(g, 12, 13, 8, 8, R);
    rect(g, 10, 3, 4, 3, ramp("#5a7a2a").m);
    for (let a = 0; a < 5; a += 1) disc(g, 8 + a * 2, 10 + (a % 2) * 5, 1.1, ramp("#d8ff9a"));
    drop(g, 9, 20, R);
    drop(g, 15, 20, R);
  },
  fangNecklace(g) {
    for (let a = 0; a <= 20; a += 1) {
      const t = Math.PI * 0.05 + (a / 20) * Math.PI * 0.9;
      p(g, 12 + Math.cos(t) * 10, 2 + Math.sin(t) * 9, CLOTH.d);
    }
    for (const [x, y] of [[6, 8], [12, 10], [18, 8]]) poly(g, [[x - 2, y], [x + 2, y], [x, y + 9]], BONE);
    for (const [x, y] of [[6, 8], [12, 10], [18, 8]]) rect(g, x - 1, y - 1, 3, 2, GOLD.m);
  },
  hexDoll(g) {
    const R = ramp("#b07ad0");
    disc(g, 12, 6, 4.5, R);
    box(g, 8, 10, 9, 9, R);
    rect(g, 4, 11, 4, 3, R.m);
    rect(g, 17, 11, 4, 3, R.m);
    rect(g, 9, 19, 3, 4, R.d);
    rect(g, 13, 19, 3, 4, R.d);
    line(g, 9, 4, 11, 6, INK);
    line(g, 11, 4, 9, 6, INK);
    line(g, 13, 4, 15, 6, INK);
    line(g, 15, 4, 13, 6, INK);
    line(g, 18, 2, 14, 13, SILVER.l);
    disc(g, 18.5, 2, 1.4, BLOOD);
    line(g, 4, 18, 10, 15, SILVER.l);
    disc(g, 4, 18.5, 1.2, GOLD);
    rect(g, 10, 13, 5, 1, R.k);
  },
  ironStart(g) {
    box(g, 2, 9, 4, 6, CLOTH);
    box(g, 18, 9, 4, 6, CLOTH);
    box(g, 5, 5, 14, 14, SILVER);
    rect(g, 8, 8, 8, 8, ramp("#3a4250").m);
    rect(g, 11, 8, 2, 8, SILVER.l);
    rect(g, 12, 11, 6, 2, GOLD.m);
    p(g, 6, 6, W);
  },
  thrift(g) {
    const R = ramp("#b04a5a");
    poly(g, [[3, 10], [21, 10], [20, 19], [17, 22], [7, 22], [4, 19]], R);
    rect(g, 3, 9, 18, 3, GOLD.m);
    rect(g, 3, 9, 18, 1, GOLD.h);
    disc(g, 10, 7, 1.8, GOLD);
    disc(g, 14, 7, 1.8, GOLD);
    rect(g, 7, 15, 10, 1, R.d);
    p(g, 6, 13, R.h);
    coinFace(g, 12, 18, 2.2, GOLD);
  },

  keenEdge(g) {
    poly(g, [[11, 1], [13, 1], [14, 3], [14, 15], [10, 15], [10, 3]], ramp("#dce4f0"));
    line(g, 12, 2, 12, 14, W);
    rect(g, 6, 15, 12, 2, GOLD.m);
    rect(g, 6, 15, 12, 1, GOLD.h);
    rect(g, 11, 17, 3, 5, WOOD.m);
    disc(g, 12.5, 22.5, 1.5, GOLD);
    spark(g, 17, 4);
  },
  vigorCharm(g) {
    line(g, 6, 1, 12, 6, GOLD.d);
    line(g, 18, 1, 12, 6, GOLD.d);
    poly(g, [[12, 5], [20, 12], [12, 22], [4, 12]], GOLD);
    heartShape(g, 12, 12.5, 3.6, ramp("#f04a5a"));
    p(g, 10, 10, W);
    rect(g, 11, 12, 3, 1, W);
    rect(g, 12, 11, 1, 3, W);
  },
  fatPurse(g) {
    sack(g, GOLD);
    rect(g, 9, 13, 7, 6, GOLD.d);
    rect(g, 11, 12, 2, 8, ramp("#fff0b0").m);
    rect(g, 9, 14, 6, 1, ramp("#fff0b0").m);
    rect(g, 10, 17, 6, 1, ramp("#fff0b0").m);
    for (const [x, y] of [[4, 21], [19, 21], [7, 22]]) coinFace(g, x, y, 2.2, GOLD);
    spark(g, 19, 6);
  },

};

// ---------- Map stops

const STOP = {
  fight(g) {
    line(g, 3, 20, 18, 3, SILVER.l, 2);
    line(g, 4, 20, 19, 4, W);
    line(g, 21, 20, 6, 3, SILVER.m, 2);
    rect(g, 3, 16, 6, 2, GOLD.m);
    rect(g, 15, 16, 6, 2, GOLD.m);
    line(g, 1, 22, 4, 19, WOOD.m, 2);
    line(g, 22, 22, 19, 19, WOOD.m, 2);
  },
  elite(g) {
    poly(g, [[4, 9], [1, 1], [7, 6]], BONE);
    poly(g, [[20, 9], [23, 1], [17, 6]], BONE);
    skull(g, 12, 10, ramp("#e8dcc0"), [210, 40, 40]);
    p(g, 9, 9, [255, 140, 120]);
    p(g, 15, 9, [255, 140, 120]);
  },
  shop(g) {
    for (let i = 0; i < 6; i += 1) rect(g, 2 + i * 3.4, 3, 3.4, 5, i % 2 ? BLOOD.m : [240, 232, 214]);
    for (let i = 0; i < 6; i += 1) ell(g, 3.7 + i * 3.4, 8, 1.7, 1.2, i % 2 ? BLOOD : BONE);
    rect(g, 3, 9, 1, 12, WOOD.m);
    rect(g, 20, 9, 1, 12, WOOD.m);
    box(g, 3, 15, 18, 6, WOOD);
    coinFace(g, 9, 13, 2.6, GOLD);
    potion(g, ramp("#e05a8a"), 15);
  },
  camp(g) {
    line(g, 3, 21, 20, 16, WOOD.m, 2);
    line(g, 3, 16, 20, 21, WOOD.d, 2);
    flame(g, 8, 17, 10, 2.6, ramp("#e8501a"));
    flame(g, 16, 17, 11, 2.6, ramp("#e8501a"));
    flame(g, 12, 18, 16, 3.6);
    for (const [x, y] of [[6, 4], [18, 5], [15, 1]]) p(g, x, y, [255, 200, 90]);
  },
  treasure(g) {
    box(g, 3, 11, 18, 10, WOOD);
    poly(g, [[3, 11], [5, 5], [19, 5], [21, 11]], WOOD);
    rect(g, 3, 10, 18, 2, GOLD.m);
    rect(g, 3, 16, 18, 1, WOOD.d);
    for (const x of [6, 17]) rect(g, x, 5, 2, 16, GOLD.d);
    box(g, 10, 10, 5, 5, GOLD);
    rect(g, 12, 12, 1, 2, INK);
    spark(g, 20, 3, [255, 236, 150]);
    spark(g, 3, 3, [255, 236, 150]);
  },
  mint(g) {
    box(g, 4, 2, 16, 4, IRON);
    rect(g, 10, 6, 4, 6, SILVER.m);
    rect(g, 10, 6, 1, 6, SILVER.h);
    box(g, 6, 11, 12, 3, SILVER);
    coinFace(g, 12, 17, 3.4, GOLD);
    box(g, 3, 20, 18, 3, IRON);
    spark(g, 18, 15, [255, 236, 150]);
    spark(g, 6, 16, [255, 236, 150]);
  },
  forger(g) {
    poly(g, [[2, 10], [21, 10], [21, 12], [17, 14], [16, 18], [19, 21], [5, 21], [8, 18], [7, 14], [2, 13]], IRON);
    rect(g, 2, 10, 19, 1, IRON.h);
    line(g, 11, 2, 18, 9, WOOD.l, 2);
    box(g, 6, 1, 7, 5, SILVER);
    for (const [x, y] of [[15, 7], [20, 6], [4, 7]]) spark(g, x, y, [255, 200, 90]);
  },
  boss(g) {
    skull(g, 12, 13, ramp("#f0e6cc"), [255, 70, 50]);
    rect(g, 5, 3, 15, 3, GOLD.m);
    for (const x of [5, 11, 17]) poly(g, [[x, 3], [x + 3, 3], [x + 1.5, 0]], GOLD);
    rect(g, 5, 3, 15, 1, GOLD.h);
    rect(g, 11, 4, 2, 1, BLOOD.m);
  },
  event(g) {
    const R = ramp("#8a6ae0");
    disc(g, 12, 12, 10, R);
    ring(g, 12, 12, 10, R.h);
    const Q = [255, 240, 200];
    rect(g, 8, 6, 8, 2, Q);
    rect(g, 14, 7, 3, 4, Q);
    rect(g, 11, 10, 4, 2, Q);
    rect(g, 11, 12, 2, 2, Q);
    rect(g, 11, 16, 2, 2, Q);
    rect(g, 8, 6, 1, 3, Q);
    spark(g, 19, 4);
  },
  lock(g) {
    ring(g, 12, 9, 5, SILVER.l, 2);
    for (let y = 10; y < 24; y += 1) for (let x = 0; x < N; x += 1) if (g[y][x] && y >= 10) g[y][x] = null;
    rect(g, 7, 9, 2, 3, SILVER.l);
    rect(g, 15, 9, 2, 3, SILVER.l);
    box(g, 5, 11, 14, 11, GOLD);
    disc(g, 12, 15, 1.6, INK, INK);
    rect(g, 11, 16, 2, 3, INK);
  },
  gem(g) {
    poly(g, [[7, 4], [17, 4], [21, 9], [12, 21], [3, 9]], ramp("#b48cff"));
    line(g, 3, 9, 21, 9, ramp("#b48cff").h);
    line(g, 8, 4, 12, 9, ramp("#b48cff").l);
    line(g, 16, 4, 12, 9, ramp("#b48cff").d);
    p(g, 8, 6, W);
  },
  map(g) {
    RELIC.oldMap(g);
  },
  coin(g) {
    coinFace(g, 12, 12, 9, GOLD);
    rect(g, 10, 7, 4, 10, GOLD.d);
    rect(g, 11, 7, 1, 10, GOLD.h);
  },
};

// ---------- Coins

const COIN = {
  plain(g) {
    STOP.coin(g);
  },
  sun(g) {
    for (let a = 0; a < 8; a += 1) {
      const t = (a / 8) * Math.PI * 2;
      line(g, 12 + Math.cos(t) * 8, 12 + Math.sin(t) * 8, 12 + Math.cos(t) * 11, 12 + Math.sin(t) * 11, GOLD.h);
    }
    coinFace(g, 12, 12, 8, ramp("#ffc83a"));
    disc(g, 12, 12, 3.4, ramp("#fff0a0"));
  },
  moon(g) {
    coinFace(g, 12, 12, 9, ramp("#5a6ab0"));
    const M = ramp("#e8f0ff");
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (Math.hypot(x - 11, y - 12) < 5.6 && Math.hypot(x - 14, y - 10) > 4.4) p(g, x, y, x < 9 ? M.h : M.m);
    p(g, 17, 16, W);
    p(g, 16, 5, M.m);
  },
  twin(g) {
    coinFace(g, 9, 10, 7, GOLD);
    coinFace(g, 15, 14, 7, SILVER);
    rect(g, 14, 11, 2, 6, SILVER.d);
  },
  swing(g) {
    coinFace(g, 12, 12, 9, ramp("#e8a84a"));
    line(g, 7, 9, 16, 9, INK);
    poly(g, [[16, 7], [18, 9], [16, 11]], ramp("#fff0c0"), INK);
    line(g, 8, 15, 17, 15, INK);
    poly(g, [[8, 13], [6, 15], [8, 17]], ramp("#fff0c0"), INK);
  },
  cursed(g) {
    coinFace(g, 12, 12, 9, ramp("#7a4aa8"));
    skull(g, 12, 11, ramp("#e8dcf8"), [170, 255, 120]);
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (g[y][x] && Math.hypot(x - 12, y - 12) > 9.5) g[y][x] = null;
  },
  seeker(g) {
    coinFace(g, 12, 12, 9, ramp("#6ad0b8"));
    poly(g, [[12, 4], [14, 12], [12, 20], [10, 12]], ramp("#f0f8f4"));
    poly(g, [[12, 4], [14, 12], [10, 12]], BLOOD);
    disc(g, 12, 12, 1.2, GOLD, GOLD.m);
  },
  fate(g) {
    coinFace(g, 12, 12, 9.5, ramp("#c88aff"));
    ring(g, 12, 12, 6, GOLD.m);
    const st = [];
    for (let i = 0; i < 10; i += 1) {
      const t = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 1.8 : 4.4;
      st.push([12 + Math.cos(t) * r, 12.3 + Math.sin(t) * r]);
    }
    poly(g, st, ramp("#fff2b0"));
    spark(g, 19, 4);
  },
};

// ---------- Events

const EVENT = {
  well(g) {
    poly(g, [[3, 7], [12, 2], [21, 7]], ramp("#b04a3a"));
    rect(g, 5, 7, 2, 8, WOOD.m);
    rect(g, 17, 7, 2, 8, WOOD.m);
    line(g, 6, 9, 18, 9, WOOD.d);
    rect(g, 11, 9, 1, 4, CLOTH.d);
    box(g, 10, 12, 4, 3, WOOD);
    box(g, 3, 15, 18, 8, STONE);
    for (let x = 4; x < 21; x += 4) rect(g, x, 18, 1, 2, STONE.d);
    rect(g, 3, 19, 18, 1, STONE.d);
  },
  altar(g) {
    box(g, 4, 12, 16, 10, STONE);
    rect(g, 2, 11, 20, 2, STONE.l);
    for (const [x, y] of [[7, 13], [14, 16], [10, 19]]) drop(g, x, y, BLOOD);
    poly(g, [[12, 1], [16, 6], [12, 11], [8, 6]], ramp("#ff6a8a"));
    p(g, 11, 4, W);
  },
  anvil(g) {
    STOP.forger(g);
  },
  shrine(g) {
    poly(g, [[2, 8], [12, 1], [22, 8]], BLOOD);
    rect(g, 4, 8, 2, 14, BLOOD.m);
    rect(g, 18, 8, 2, 14, BLOOD.m);
    rect(g, 2, 10, 20, 2, BLOOD.d);
    box(g, 8, 16, 8, 5, GOLD);
    flame(g, 10, 15, 4, 1);
    flame(g, 14, 15, 4, 1);
  },
  chest(g) {
    STOP.treasure(g);
    line(g, 0, 21, 23, 21, SILVER.m);
  },
  scroll(g) {
    const R = ramp("#e8d4a0");
    box(g, 4, 4, 16, 16, R);
    ell(g, 4, 12, 2, 8.5, R);
    ell(g, 20, 12, 2, 8.5, R);
    for (let y = 7; y < 18; y += 2) line(g, 7, y, 7 + ((y * 7) % 9) + 3, y, R.d);
    for (const [x, y] of [[8, 16], [10, 16], [12, 16], [14, 16]]) disc(g, x, y, 0.8, y % 2 ? GOLD : SILVER, x % 4 ? GOLD.m : SILVER.l);
  },
  bridge(g) {
    for (let x = 1; x < 23; x += 1) {
      const y = 14 - Math.sin((x / 22) * Math.PI) * 5;
      rect(g, x, y, 1, 3, WOOD.m);
      if (x % 3 === 0) rect(g, x, y, 1, 3, WOOD.d);
    }
    for (const x of [2, 21]) rect(g, x, 6, 2, 16, WOOD.d);
    for (let x = 0; x < N; x += 1) rect(g, x, 20, 1, 4, x % 4 ? ramp("#3a8ac8").m : ramp("#3a8ac8").h);
  },
  shovel(g) {
    line(g, 4, 3, 13, 12, WOOD.m, 2);
    rect(g, 2, 1, 5, 2, WOOD.d);
    poly(g, [[12, 11], [17, 10], [22, 17], [18, 22], [11, 17]], SILVER);
    line(g, 13, 13, 18, 19, W);
    ell(g, 6, 21, 6, 2, ramp("#6a4a32"));
  },
  idol(g) {
    RELIC.heavyIdol(g);
  },
  dummy(g) {
    rect(g, 11, 14, 2, 9, WOOD.m);
    rect(g, 4, 10, 16, 2, WOOD.m);
    disc(g, 12, 6, 4, ramp("#d8b86a"));
    ell(g, 12, 13, 4, 4, ramp("#d8b86a"));
    ring(g, 12, 13, 2.5, BLOOD.m);
    p(g, 12, 13, BLOOD.m);
    line(g, 10, 5, 11, 6, INK);
    line(g, 14, 5, 13, 6, INK);
  },
  cart(g) {
    box(g, 3, 8, 18, 9, WOOD);
    for (const [x, c] of [[6, GOLD], [11, SILVER], [16, ramp("#c88aff")]]) coinFace(g, x, 6, 2.5, c);
    disc(g, 7, 19, 3.4, WOOD);
    disc(g, 17, 19, 3.4, WOOD);
    disc(g, 7, 19, 1, IRON, IRON.m);
    disc(g, 17, 19, 1, IRON, IRON.m);
  },
  book(g) {
    poly(g, [[2, 6], [12, 8], [12, 21], [2, 19]], ramp("#5a7ad8"));
    poly(g, [[22, 6], [12, 8], [12, 21], [22, 19]], ramp("#4a62b8"));
    poly(g, [[3, 6], [12, 8], [12, 19], [3, 17]], ramp("#f4ecd8"));
    poly(g, [[21, 6], [12, 8], [12, 19], [21, 17]], ramp("#e8dcc4"));
    for (let y = 10; y < 17; y += 2) {
      line(g, 5, y - 1, 10, y, ramp("#a8987a").m);
      line(g, 14, y, 19, y - 1, ramp("#a8987a").m);
    }
    spark(g, 18, 3, ramp("#ffe07a").m);
  },
  fire(g) {
    rect(g, 0, 18, 24, 2, WOOD.m);
    for (const x of [4, 12, 20]) flame(g, x, 18, 16, 4);
    flame(g, 8, 18, 10, 2.5);
    flame(g, 16, 18, 10, 2.5);
  },
  fountain(g) {
    const R = ramp("#9ab4ff");
    ell(g, 12, 19, 10, 3.5, STONE);
    ell(g, 12, 18.5, 8, 2, R);
    rect(g, 11, 8, 2, 10, STONE.m);
    ell(g, 12, 8, 5, 1.6, STONE);
    for (let a = 0; a < 10; a += 1) {
      p(g, 7 - a * 0.25, 9 + a, R.h);
      p(g, 17 + a * 0.25, 9 + a, R.h);
    }
    drop(g, 12, 3, R);
    spark(g, 19, 4, ramp("#e0ecff").m);
  },
};


// ---------- Status and effect icons: bold shapes that read at 16-20px

const STATUS = {
  bleed(g) {
    const R = ramp("#e0283c");
    poly(g, [[12, 1], [19, 12], [5, 12]], R);
    disc(g, 12, 14.5, 7.2, R);
    rect(g, 8, 10, 2, 5, R.h);
    p(g, 9, 9, W);
  },
  burn(g) {
    flame(g, 12, 22, 22, 6.5);
    flame(g, 12, 22, 12, 3.2, ramp("#ffd45a"));
  },
  poison(g) {
    const R = ramp("#7ad83a");
    disc(g, 12, 14, 8.5, R);
    poly(g, [[8, 7], [16, 7], [14, 2], [10, 2]], R);
    rect(g, 9, 1, 6, 2, ramp("#5a7a2a").m);
    rect(g, 8, 12, 3, 3, INK);
    rect(g, 13, 12, 3, 3, INK);
    rect(g, 10, 17, 4, 1, INK);
    p(g, 7, 10, W);
  },
  regen(g) {
    const R = ramp("#4ad07a");
    rect(g, 9, 2, 6, 20, R.m);
    rect(g, 2, 9, 20, 6, R.m);
    rect(g, 9, 2, 2, 20, R.h);
    rect(g, 2, 9, 20, 2, R.h);
    rect(g, 13, 2, 2, 20, R.d);
    rect(g, 2, 13, 20, 2, R.d);
  },
  thorns(g) {
    const R = ramp("#5aa040");
    const T = ramp("#e8f0b0");
    line(g, 3, 20, 21, 4, R.m, 3);
    for (const [x, y] of [[6, 17], [11, 12], [16, 8]]) {
      poly(g, [[x - 1, y - 1], [x + 2, y - 1], [x - 4, y - 7]], T);
      poly(g, [[x + 2, y + 2], [x + 2, y - 1], [x + 8, y + 4]], T);
    }
    line(g, 4, 20, 21, 5, R.h);
  },

  weak(g) {
    // A snapped blade and a falling arrow: hits deal less.
    poly(g, [[2, 14], [9, 7], [11, 9], [4, 16]], SILVER);
    poly(g, [[11, 5], [15, 1], [17, 3], [13, 7]], SILVER);
    line(g, 1, 17, 5, 21, GOLD.m, 2);
    const A = ramp("#b47aff");
    rect(g, 16, 8, 4, 9, A.m);
    poly(g, [[12, 16], [24, 16], [18, 23]], A);
    rect(g, 16, 8, 1, 9, A.h);
  },
  expose(g) {
    const R = ramp("#ff8a3a");
    ring(g, 12, 12, 10, R.m, 2);
    ring(g, 12, 12, 5.5, R.m, 2);
    disc(g, 12, 12, 2, R, R.h);
    rect(g, 11, 0, 2, 5, R.h);
    rect(g, 11, 19, 2, 5, R.h);
    rect(g, 0, 11, 5, 2, R.h);
    rect(g, 19, 11, 5, 2, R.h);
  },
  focus(g) {
    const R = ramp("#5ac8f0");
    ell(g, 12, 12, 11, 7, ramp("#e8f4ff"));
    disc(g, 12, 12, 5, R);
    disc(g, 12, 12, 2.2, ramp("#1a2a4a"), ramp("#1a2a4a").m);
    p(g, 10, 10, W);
  },
  armor(g) {
    poly(g, [[3, 2], [21, 2], [21, 12], [12, 22], [3, 12]], ramp("#7aa8e8"));
    poly(g, [[6, 5], [18, 5], [18, 11], [12, 18], [6, 11]], ramp("#a8ccff"));
    rect(g, 11, 5, 2, 13, ramp("#5a80c0").m);
    p(g, 7, 6, W);
  },
  rise(g) {
    const B2 = ramp("#e8e0d0");
    ell(g, 12, 13, 9, 8, B2);
    rect(g, 7, 19, 11, 4, B2.m);
    rect(g, 7, 22, 11, 1, B2.d);
    rect(g, 7, 11, 4, 4, [120, 230, 150]);
    rect(g, 14, 11, 4, 4, [120, 230, 150]);
    rect(g, 12, 16, 1, 2, INK);
    for (const x of [9, 12, 15]) p(g, x, 21, INK);
    poly(g, [[12, 0], [17, 6], [7, 6]], ramp("#78e696"));
  },

  armored(g) {
    STATUS.armor(g);
    for (const [x, y] of [[7, 7], [16, 7], [12, 15]]) disc(g, x, y, 1.2, SILVER, SILVER.h);
  },
  splitting(g) {
    const R = ramp("#6ad0a0");
    ell(g, 7, 14, 6, 6, R);
    ell(g, 17, 14, 6, 6, R);
    line(g, 12, 4, 12, 22, INK);
    rect(g, 5, 12, 2, 2, INK);
    rect(g, 17, 12, 2, 2, INK);
  },
  thieving(g) {
    coinFace(g, 15, 9, 6, GOLD);
    const S = ramp("#c89068");
    poly(g, [[1, 22], [3, 13], [10, 11], [13, 15], [9, 17], [9, 22]], S);
    rect(g, 10, 11, 3, 2, S.l);
  },
  frenzied(g) {
    const R = ramp("#ff4a3a");
    flame(g, 12, 23, 23, 7.5, R);
    rect(g, 7, 12, 4, 2, INK);
    rect(g, 13, 12, 4, 2, INK);
    line(g, 7, 10, 10, 11, INK);
    line(g, 17, 10, 14, 11, INK);
    rect(g, 9, 17, 6, 1, INK);
  },
  dmg(g) {
    poly(g, [[19, 2], [22, 2], [22, 5], [9, 18], [6, 15]], ramp("#e8eef8"));
    line(g, 20, 3, 8, 15, W);
    line(g, 4, 13, 11, 20, GOLD.m, 2);
    line(g, 2, 22, 6, 18, WOOD.m, 2);
  },
  heal(g) {
    heartShape(g, 12, 11, 7.5, ramp("#ff5a7a"));
    rect(g, 6, 6, 2, 2, W);
  },

  lifesteal(g) {
    heartShape(g, 12, 13, 6.5, ramp("#a8182c"));
    for (const x of [8, 14]) {
      rect(g, x, 2, 3, 8, [250, 246, 236]);
      p(g, x + 1, 10, [250, 246, 236]);
      rect(g, x, 2, 1, 8, [255, 255, 255]);
    }
    p(g, 6, 9, W);
  },
  steal(g) {
    STATUS.thieving(g);
  },
  pierce(g) {
    line(g, 2, 22, 20, 4, WOOD.l, 2);
    poly(g, [[22, 2], [13, 4], [20, 11]], SILVER);
    poly(g, [[2, 22], [2, 16], [5, 19]], ramp("#e05a5a"));
    poly(g, [[2, 22], [8, 22], [5, 19]], ramp("#e05a5a"));
  },
  jinx(g) {
    coinFace(g, 12, 12, 10, ramp("#9a6ae0"));
    ell(g, 12, 12, 6, 4, ramp("#f0e8ff"));
    disc(g, 12, 12, 2, INK, INK);
  },
  seal(g) {
    STOP.lock(g);
  },
  star(g) {
    const st = [];
    for (let i = 0; i < 10; i += 1) {
      const t = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 4.4 : 11;
      st.push([12 + Math.cos(t) * r, 12.5 + Math.sin(t) * r]);
    }
    poly(g, st, ramp("#c8a0ff"));
  },
  info(g) {
    disc(g, 12, 12, 10, ramp("#3a4a6a"));
    rect(g, 11, 6, 3, 3, W);
    rect(g, 11, 10, 3, 8, W);
  },
};

export const ART = {};
for (const [k, f] of Object.entries(RELIC)) ART[`relic-${k}`] = f;
for (const [k, f] of Object.entries(STOP)) ART[k] = f;
for (const [k, f] of Object.entries(COIN)) ART[`coin-${k}`] = f;
for (const [k, f] of Object.entries(EVENT)) ART[`ev-${k}`] = f;
for (const [k, f] of Object.entries(STATUS)) ART[`st-${k}`] = f;

export function drawArt(name) {
  const f = ART[name];
  if (!f) return null;
  const g = grid();
  f(g);
  outline(g);
  return g;
}
