/** 16x16 pixel icons for relics, map stops and coins. One shape per icon, tinted per relic. */

import { drawArt, N as N24, ART } from "./art24.js?v=110004";

const S = 16;
const INK = [16, 12, 14];
const W = [255, 252, 240];

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(c, k) {
  return c.map((v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))));
}
function ramp(tint) {
  const base = hex(tint);
  return { h: shade(base, 0.45), l: shade(base, 0.12), m: base, d: shade(base, -0.42) };
}

function grid() {
  return Array.from({ length: S }, () => Array(S).fill(null));
}
function p(g, x, y, c) {
  if (x >= 0 && y >= 0 && x < S && y < S) g[y][x] = c;
}
function r(g, x, y, w, h, c) {
  for (let yy = y; yy < y + h; yy += 1) for (let xx = x; xx < x + w; xx += 1) p(g, xx, yy, c);
}
function disc(g, cx, cy, rad, R) {
  for (let y = 0; y < S; y += 1)
    for (let x = 0; x < S; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= rad * rad + 0.5) {
        const t = -(dx + dy) / (rad * 2);
        p(g, x, y, t > 0.25 ? R.h : t > -0.05 ? R.l : t > -0.35 ? R.m : R.d);
      }
    }
}
function ring(g, cx, cy, rad, c) {
  for (let a = 0; a < 64; a += 1) p(g, Math.round(cx + Math.cos((a / 64) * 6.283) * rad), Math.round(cy + Math.sin((a / 64) * 6.283) * rad), c);
}
function line(g, x0, y0, x1, y1, c) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i += 1) p(g, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
}
function outline(g) {
  const add = [];
  for (let y = 0; y < S; y += 1)
    for (let x = 0; x < S; x += 1) {
      if (g[y][x]) continue;
      if ([[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dy, dx]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== INK)) add.push([x, y]);
    }
  for (const [x, y] of add) g[y][x] = INK;
}

const GOLD = ramp("#f0c14b");
const STEEL = ramp("#b8c0cc");
const WOOD = ramp("#9a6a3a");

const DRAW = {
  coin(g, R) { disc(g, 8, 8, 6, GOLD); ring(g, 8, 8, 4, GOLD.d); r(g, 7, 6, 2, 5, GOLD.h); },
  rosary(g, R) { for (let i = 0; i < 9; i += 1) p(g, 3 + i, 3 + Math.round(Math.sin(i / 2.6) * 2), R.l); for (let i = 0; i < 6; i += 1) p(g, 11 - i, 5 + i, R.m); r(g, 6, 9, 1, 6, GOLD.l); r(g, 4, 11, 5, 1, GOLD.l); },
  hook(g, R) { r(g, 9, 2, 2, 9, STEEL.l); for (let i = 0; i < 6; i += 1) p(g, 9 - i, 11 + Math.round(Math.sin(i / 1.9) * 2), STEEL.m); p(g, 4, 9, STEEL.h); p(g, 4, 8, R.m); p(g, 8, 13, R.m); },
  horn(g, R) { for (let i = 0; i < 10; i += 1) r(g, 3 + i, 8 - Math.floor(i / 3), 2, 2 + Math.floor(i / 3), i < 7 ? R.l : R.m); r(g, 12, 3, 2, 8, GOLD.l); },
  shield(g, R) { for (let y = 2; y < 15; y += 1) { const hw = y < 9 ? 5 : 5 - (y - 8); for (let x = 8 - hw; x <= 7 + hw; x += 1) p(g, x, y, x < 8 ? R.l : R.m); } r(g, 7, 3, 2, 10, R.d); r(g, 4, 6, 8, 2, R.h); },
  gem(g, R) { for (let y = 3; y < 14; y += 1) { const hw = y < 7 ? y - 2 : 13 - y; for (let x = 8 - hw; x <= 8 + hw; x += 1) p(g, x, y, x < 8 ? (y < 7 ? R.h : R.l) : y < 7 ? R.l : R.d); } },
  leaf(g, R) { for (let y = 2; y < 14; y += 1) { const hw = Math.round(Math.sin(((y - 2) / 12) * 3.14) * 5); for (let x = 8 - hw; x <= 8 + hw; x += 1) p(g, x, y, x < 8 ? R.l : R.m); } line(g, 8, 3, 8, 15, R.d); },
  thorn(g, R) { r(g, 7, 2, 2, 12, R.m); for (const [x, y, d] of [[4, 4, 1], [11, 6, -1], [4, 9, 1], [11, 11, -1]]) { p(g, x, y, R.h); p(g, x + d, y, R.l); p(g, x + 2 * d, y, R.m); } },
  vial(g, R) { r(g, 6, 2, 4, 2, WOOD.l); r(g, 7, 4, 2, 2, [220, 236, 240]); disc(g, 8, 10, 4, R); p(g, 6, 8, W); },
  feather(g, R) { for (let i = 0; i < 11; i += 1) { r(g, 3 + i, 12 - i, 3, 1, i % 2 ? R.l : R.h); } line(g, 2, 14, 13, 3, R.d); },
  fang(g, R) { for (let y = 2; y < 14; y += 1) { const hw = Math.max(0, Math.round((14 - y) / 3)); for (let x = 8 - hw; x <= 8 + hw; x += 1) p(g, x, y, x < 8 ? W : [214, 206, 190]); } p(g, 8, 13, R.m); p(g, 8, 14, R.m); r(g, 4, 2, 9, 2, R.m); },
  bag(g, R) { disc(g, 8, 10, 5, R); r(g, 6, 3, 4, 3, R.d); r(g, 5, 5, 6, 1, GOLD.l); },
  map(g, R) { r(g, 2, 3, 12, 10, R.l); r(g, 2, 3, 12, 1, R.h); for (let i = 0; i < 5; i += 1) p(g, 4 + i * 2, 9 - (i % 2) * 2, [170, 50, 50]); p(g, 12, 5, [170, 50, 50]); p(g, 11, 6, [170, 50, 50]); },
  crown(g, R) { r(g, 2, 8, 12, 5, R.m); r(g, 2, 8, 12, 1, R.h); for (const x of [2, 7, 12]) { r(g, x, 5, 2, 3, R.l); p(g, x, 4, R.h); } p(g, 8, 10, [255, 255, 255]); p(g, 4, 10, [80, 170, 240]); p(g, 11, 10, [80, 170, 240]); },
  eye(g, R) { for (let x = 2; x < 14; x += 1) { const hw = Math.round(Math.sin(((x - 2) / 12) * 3.14) * 4); r(g, x, 8 - hw, 1, hw * 2 + 1, W); } disc(g, 8, 8, 3, R); r(g, 8, 7, 1, 2, INK); p(g, 7, 7, W); },
  sun(g, R) { for (let a = 0; a < 8; a += 1) line(g, 8, 8, Math.round(8 + Math.cos(a * 0.785) * 7), Math.round(8 + Math.sin(a * 0.785) * 7), R.m); disc(g, 8, 8, 4, R); },
  mirror(g, R) { disc(g, 8, 7, 5, R); disc(g, 7, 6, 2, { h: W, l: W, m: R.h, d: R.l }); r(g, 7, 12, 2, 3, GOLD.m); r(g, 5, 14, 6, 1, GOLD.l); },
  core(g, R) { disc(g, 8, 8, 6, STEEL); disc(g, 8, 8, 3, R); p(g, 7, 7, W); },
  scope(g, R) { ring(g, 8, 8, 6, R.m); ring(g, 8, 8, 5, R.d); r(g, 8, 1, 1, 15, R.l); r(g, 1, 8, 15, 1, R.l); p(g, 8, 8, [255, 70, 70]); },
  thumb(g, R) { r(g, 4, 7, 7, 7, R.l); r(g, 4, 7, 2, 7, R.h); r(g, 9, 3, 3, 6, R.l); r(g, 10, 3, 2, 2, R.h); disc(g, 12, 3, 2, GOLD); },
  clasp(g, R) { ring(g, 5, 8, 3, R.m); ring(g, 11, 8, 3, R.m); r(g, 7, 7, 3, 2, R.l); },
  heart(g, R) { disc(g, 5, 6, 3, R); disc(g, 11, 6, 3, R); for (let y = 7; y < 14; y += 1) { const hw = 14 - y; for (let x = 8 - hw; x <= 7 + hw; x += 1) p(g, x, y, x < 8 ? R.l : R.m); } p(g, 4, 5, W); },
  hourglass(g, R) { r(g, 3, 2, 10, 2, WOOD.l); r(g, 3, 12, 10, 2, WOOD.l); for (let y = 4; y < 12; y += 1) { const hw = Math.abs(y - 7.5) < 1 ? 1 : Math.round(Math.abs(y - 7.5)); r(g, 8 - hw, y, hw * 2, 1, y > 8 ? R.m : [220, 230, 240]); } },
  chalice(g, R) { for (let y = 3; y < 9; y += 1) r(g, 3 + (y - 3) / 2, y, 10 - (y - 3), 1, GOLD.l); r(g, 4, 3, 8, 2, R.m); r(g, 7, 9, 2, 4, GOLD.m); r(g, 5, 13, 6, 1, GOLD.d); },
  stone(g, R) { disc(g, 8, 9, 6, R); r(g, 3, 12, 10, 1, R.d); p(g, 6, 6, W); },
  ring(g, R) { ring(g, 8, 9, 5, GOLD.l); ring(g, 8, 9, 4, GOLD.m); disc(g, 8, 4, 2, R); },
  blade(g, R) { for (let i = 0; i < 9; i += 1) r(g, 4 + i, 11 - i, 2, 1, i < 7 ? STEEL.h : STEEL.l); line(g, 3, 9, 6, 12, WOOD.l); p(g, 2, 13, R.m); p(g, 3, 12, R.m); },
  doll(g, R) { disc(g, 8, 5, 3, R); r(g, 6, 8, 5, 6, R.m); r(g, 4, 9, 9, 1, R.l); p(g, 7, 5, INK); p(g, 9, 5, INK); line(g, 6, 11, 10, 13, [220, 220, 220]); },
  // map stops
  fight(g) { line(g, 3, 13, 12, 2, STEEL.h); line(g, 4, 13, 13, 2, STEEL.l); r(g, 3, 10, 4, 1, GOLD.m); line(g, 2, 14, 4, 12, WOOD.l); line(g, 13, 13, 4, 2, STEEL.l); line(g, 12, 13, 3, 2, STEEL.m); r(g, 9, 10, 4, 1, GOLD.m); },
  elite(g) { disc(g, 8, 7, 5, { h: W, l: [236, 228, 210], m: [200, 188, 170], d: [140, 128, 116] }); r(g, 5, 6, 2, 2, INK); r(g, 9, 6, 2, 2, INK); r(g, 6, 12, 5, 2, [220, 210, 190]); p(g, 7, 13, INK); p(g, 9, 13, INK); p(g, 8, 9, INK); },
  shop(g) { DRAW.bag(g, ramp("#b98a5a")); disc(g, 8, 11, 2, GOLD); },
  camp(g) { line(g, 3, 14, 13, 11, WOOD.l); line(g, 3, 11, 13, 14, WOOD.m); for (let y = 3; y < 12; y += 1) { const hw = Math.round(Math.sin(((y - 3) / 9) * 2.4) * 4); for (let x = 8 - hw; x <= 8 + hw; x += 1) p(g, x, y, Math.abs(x - 8) < hw / 2 ? [255, 230, 140] : [250, 130, 40]); } },
  treasure(g) { r(g, 2, 7, 12, 7, WOOD.m); r(g, 2, 4, 12, 4, WOOD.l); r(g, 2, 4, 12, 1, WOOD.h); r(g, 2, 7, 12, 1, GOLD.m); r(g, 7, 7, 2, 3, GOLD.l); },
  mint(g) { r(g, 3, 6, 10, 3, STEEL.l); r(g, 5, 9, 6, 3, STEEL.m); r(g, 3, 12, 10, 2, STEEL.d); r(g, 1, 6, 3, 2, STEEL.m); disc(g, 8, 3, 2, GOLD); },
  forger(g) { r(g, 3, 3, 8, 4, STEEL.l); r(g, 3, 3, 8, 1, STEEL.h); line(g, 7, 7, 12, 14, WOOD.l); line(g, 8, 7, 13, 14, WOOD.m); },
  boss(g) { DRAW.crown(g, ramp("#f0c14b")); },
  lock(g) { r(g, 4, 7, 8, 7, STEEL.m); r(g, 4, 7, 8, 1, STEEL.h); ring(g, 8, 6, 3, STEEL.l); r(g, 7, 9, 2, 3, INK); },
};

const cache = new Map();

/** 24x24 art comes first; the older 16x16 shapes stay as a fallback for anything not redrawn. */
export function iconUrl(name, tint = "#c8a060") {
  const key = `${name}|${tint}`;
  if (cache.has(key)) return cache.get(key);
  let g = drawArt(name);
  let size = N24;
  if (!g) {
    g = grid();
    (DRAW[name] || DRAW.coin)(g, ramp(tint));
    outline(g);
    size = S;
  }
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const c = g[y][x];
      if (!c) continue;
      const i = (y * size + x) * 4;
      img.data.set([c[0], c[1], c[2], 255], i);
    }
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

export function icon(name, tint, cls = "") {
  return `<img class="ico ${cls}" src="${iconUrl(name, tint)}" alt="" draggable="false">`;
}

/** A relic's own drawing, or its old shared shape when it has none. */
export function relicIconUrl(relic) {
  return ART[`relic-${relic.id}`] ? iconUrl(`relic-${relic.id}`) : iconUrl(relic.icon, relic.tint);
}

export function relicIconTag(relic, cls = "") {
  return `<img class="ico ${cls}" src="${relicIconUrl(relic)}" alt="" draggable="false">`;
}
