/** The four heroes, drawn the way the creatures are: round shading, light from the upper left,
 *  a big head, and one bold shape that tells the class apart at a glance.
 */

import { GOLD, INK, IRON, TINTS, WHITE, WOOD, ball, blank, block, outline, plot, rect, tone } from "./creature-art.js?v=461479";

const SKIN = { h: [255, 234, 212], l: [246, 204, 172], m: [218, 162, 130], d: [168, 112, 92] };
const STEEL = { h: [246, 250, 254], l: [198, 208, 222], m: [138, 150, 170], d: [80, 90, 112] };
const LEATHER = { h: [210, 162, 108], l: [160, 110, 66], m: [114, 76, 46], d: [68, 44, 30] };
const DARK = { h: [110, 100, 110], l: [76, 68, 82], m: [50, 44, 58], d: [30, 26, 38] };
const RED = { h: [255, 150, 126], l: [226, 70, 64], m: [168, 38, 50], d: [104, 20, 36] };
const CAPE = { h: [196, 60, 62], l: [156, 36, 50], m: [116, 24, 42], d: [74, 14, 32] };
const CHESTNUT = { h: [214, 150, 92], l: [164, 98, 54], m: [116, 64, 38], d: [72, 38, 28] };
const TEAL = { h: [150, 236, 220], l: [62, 176, 164], m: [30, 118, 120], d: [16, 70, 84] };
const VIOLET = { h: [206, 170, 255], l: [146, 102, 226], m: [94, 60, 170], d: [54, 30, 106] };
const SILVER = { h: [255, 255, 255], l: [232, 232, 244], m: [190, 190, 214], d: [136, 134, 168] };
const HOOD = { h: [150, 210, 110], l: [78, 150, 76], m: [42, 104, 62], d: [22, 62, 48] };
const LEAF = { h: [206, 236, 130], l: [150, 196, 84], m: [98, 146, 62], d: [58, 96, 52] };
const AUBURN = { h: [240, 150, 90], l: [200, 96, 52], m: [150, 60, 38], d: [96, 34, 30] };
const MOUTH = [150, 70, 70];
const BLUSH = [240, 150, 140];

/** Stacked rows shaded like a round body. halves[i] is the half-width of row i; lean shifts a row sideways. */
function stack(g, cx, top, halves, ramp, lean = () => 0) {
  const n = halves.length;
  const max = Math.max(...halves) + 1;
  halves.forEach((hw, i) => {
    const mid = cx + lean(i);
    for (let x = mid - hw; x <= mid + hw; x += 1) {
      plot(g, x, top + i, tone(ramp, (x - mid) / max, n > 1 ? (i / (n - 1)) * 1.6 - 0.8 : 0));
    }
  });
}

/** The top of a ball, down to a row. */
function dome(g, cx, cy, rx, ry, ramp, bottom) {
  for (let y = Math.floor(cy - ry); y <= bottom; y += 1) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1.04) plot(g, x, y, tone(ramp, nx, ny));
    }
  }
}

function face(g, cx, y, { blush = true } = {}) {
  for (const x of [cx - 5, cx + 3]) {
    rect(g, x, y, 3, 4, INK);
    plot(g, x, y, WHITE);
  }
  rect(g, cx - 1, y + 6, 3, 1, MOUTH);
  if (blush) {
    rect(g, cx - 8, y + 4, 2, 1, BLUSH);
    rect(g, cx + 7, y + 4, 2, 1, BLUSH);
  }
}

function legs(g, ramp, boot, bootTop = 53) {
  block(g, 17, 46, 6, 10, ramp);
  block(g, 25, 46, 6, 10, ramp);
  block(g, 15, bootTop, 8, 60 - bootTop, boot);
  block(g, 25, bootTop, 8, 60 - bootTop, boot);
}

function belt(g, x, y, w) {
  rect(g, x, y, w, 2, LEATHER.m);
  rect(g, x, y, w, 1, LEATHER.l);
  rect(g, 23, y, 3, 2, GOLD.l);
  plot(g, 23, y, GOLD.h);
}

function warrior(g) {
  for (let y = 30; y <= 56; y += 1) {
    const hw = 10 + Math.floor((y - 30) / 6);
    for (let x = 24 - hw; x <= 24 + hw; x += 1) {
      if (y > 54 && (x + 48) % 4 === 0) continue;
      plot(g, x, y, x < 20 ? CAPE.l : x < 28 ? CAPE.m : CAPE.d);
    }
  }
  const bx = 38;
  plot(g, bx + 2, 2, STEEL.h);
  rect(g, bx + 1, 3, 3, 2, STEEL.l);
  plot(g, bx + 3, 4, STEEL.m);
  for (let y = 5; y <= 33; y += 1) {
    [STEEL.l, STEEL.h, STEEL.m, STEEL.l, STEEL.d].forEach((c, i) => plot(g, bx + i, y, c));
  }
  rect(g, bx - 3, 34, 11, 2, GOLD.m);
  rect(g, bx - 3, 34, 10, 1, GOLD.h);
  rect(g, bx + 1, 36, 3, 7, LEATHER.d);
  rect(g, bx, 43, 5, 2, GOLD.l);
  legs(g, DARK, LEATHER);
  stack(g, 24, 29, [7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9], RED);
  rect(g, 24, 42, 1, 5, RED.d);
  stack(g, 24, 30, [6, 6, 6, 6, 6, 6, 6, 5, 4, 3], STEEL);
  rect(g, 24, 31, 1, 9, STEEL.m);
  rect(g, 18, 30, 13, 1, GOLD.m);
  rect(g, 18, 30, 6, 1, GOLD.h);
  belt(g, 16, 40, 17);
  block(g, 11, 31, 5, 8, RED);
  block(g, 11, 38, 5, 4, LEATHER);
  ball(g, 13, 44, 3, 3, SKIN);
  block(g, 32, 31, 5, 6, RED);
  block(g, 33, 36, 5, 4, LEATHER);
  ball(g, 40, 39, 3, 3, SKIN);
  ball(g, 12, 31, 4, 3, STEEL);
  rect(g, 9, 33, 7, 1, GOLD.m);
  ball(g, 36, 31, 4, 3, STEEL);
  rect(g, 33, 33, 7, 1, GOLD.m);
  ball(g, 24, 20, 9, 9, SKIN);
  for (const [x, tip, w, c] of [[15, 9, 4, CHESTNUT.l], [19, 6, 5, CHESTNUT.h], [24, 5, 5, CHESTNUT.l], [29, 7, 5, CHESTNUT.m]]) {
    for (let y = tip; y <= 11; y += 1) {
      const half = Math.min(Math.floor(w / 2), Math.floor((y - tip) / 2));
      const mid = x + Math.floor(w / 2);
      for (let xx = mid - half; xx <= mid + half; xx += 1) plot(g, xx, y, xx < mid ? c : CHESTNUT.m);
    }
  }
  dome(g, 24, 17, 10, 8, CHESTNUT, 14);
  rect(g, 14, 15, 2, 6, CHESTNUT.l);
  rect(g, 33, 15, 2, 6, CHESTNUT.d);
  rect(g, 15, 15, 19, 2, RED.l);
  rect(g, 15, 15, 8, 1, RED.h);
  rect(g, 27, 15, 7, 2, RED.m);
  rect(g, 11, 16, 4, 2, RED.l);
  rect(g, 9, 18, 3, 2, RED.m);
  rect(g, 8, 20, 2, 3, RED.m);
  rect(g, 11, 18, 2, 3, RED.d);
  for (const x of [16, 17, 20, 21, 22, 26, 27, 30, 31, 32]) plot(g, x, 17, x < 24 ? CHESTNUT.l : CHESTNUT.m);
  for (const x of [17, 21, 27, 31]) plot(g, x, 18, CHESTNUT.m);
  face(g, 24, 20);
}

function tank(g) {
  const mx = 39;
  rect(g, mx, 20, 2, 27, WOOD.m);
  rect(g, mx, 20, 1, 27, WOOD.l);
  for (const [x, y] of [[mx, 7], [mx - 7, 14], [mx + 7, 14], [mx - 5, 9], [mx + 5, 9], [mx - 5, 19], [mx + 5, 19]]) {
    rect(g, x, y, 2, 2, STEEL.l);
  }
  ball(g, mx + 0.5, 14.5, 5, 5, IRON);
  plot(g, mx - 2, 12, STEEL.h);
  block(g, 15, 46, 8, 10, IRON);
  block(g, 25, 46, 8, 10, IRON);
  block(g, 13, 54, 10, 6, STEEL);
  block(g, 25, 54, 10, 6, STEEL);
  ball(g, 29, 48, 3, 2, STEEL);
  stack(g, 24, 28, [9, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 10, 10, 10], STEEL);
  stack(g, 24, 30, Array(17).fill(4), TEAL);
  rect(g, 20, 45, 9, 2, GOLD.m);
  rect(g, 20, 45, 5, 1, GOLD.h);
  belt(g, 14, 39, 21);
  ball(g, 11, 31, 6, 5, STEEL);
  block(g, 35, 34, 6, 8, IRON);
  ball(g, 37, 31, 6, 5, STEEL);
  ball(g, mx + 0.5, 43, 4, 3, STEEL);
  ball(g, 24, 5, 4, 5, TEAL);
  ball(g, 28, 7, 4, 4, TEAL);
  rect(g, 31, 9, 3, 5, TEAL.d);
  stack(g, 24, 8, [5, 7, 8, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9, 8], STEEL);
  rect(g, 23, 10, 3, 18, GOLD.m);
  rect(g, 23, 10, 1, 18, GOLD.h);
  rect(g, 15, 15, 19, 1, GOLD.m);
  rect(g, 15, 15, 9, 1, GOLD.h);
  rect(g, 16, 17, 7, 3, INK);
  rect(g, 26, 17, 7, 3, INK);
  rect(g, 19, 18, 2, 1, TEAL.h);
  rect(g, 28, 18, 2, 1, TEAL.h);
  for (const [x, y] of [[18, 23], [20, 23], [19, 25], [28, 23], [30, 23], [29, 25]]) plot(g, x, y, STEEL.d);
  const rim = [6, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1];
  stack(g, 11, 29, rim, STEEL);
  stack(g, 11, 31, rim.slice(2, -2).map((hw) => Math.max(0, hw - 2)), TEAL);
  ball(g, 11, 41, 4, 4, GOLD);
  rect(g, 10, 39, 3, 5, GOLD.m);
  plot(g, 9, 39, WHITE);
  for (const [x, y] of [[5, 31], [17, 31], [5, 47], [17, 47]]) plot(g, x, y, STEEL.h);
}

function mage(g) {
  const ember = TINTS.magma;
  rect(g, 6, 11, 2, 50, WOOD.m);
  rect(g, 6, 11, 1, 50, WOOD.l);
  rect(g, 4, 10, 6, 2, GOLD.l);
  rect(g, 3, 7, 1, 3, GOLD.l);
  rect(g, 10, 7, 1, 3, GOLD.m);
  ball(g, 6.5, 5, 3.5, 3.5, ember);
  plot(g, 6, 0, ember.l);
  plot(g, 7, 1, ember.h);
  plot(g, 5, 3, WHITE);
  rect(g, 17, 58, 5, 3, DARK.m);
  rect(g, 27, 58, 5, 3, DARK.d);
  stack(g, 24, 29, Array.from({ length: 30 }, (_, i) => 7 + Math.round((i * 6) / 29)), VIOLET);
  rect(g, 11, 57, 27, 2, GOLD.m);
  rect(g, 11, 57, 14, 1, GOLD.h);
  rect(g, 24, 32, 1, 8, VIOLET.d);
  rect(g, 15, 40, 19, 2, GOLD.m);
  rect(g, 15, 40, 10, 1, GOLD.h);
  rect(g, 27, 42, 2, 8, GOLD.m);
  rect(g, 27, 50, 2, 1, GOLD.d);
  for (let k = 0; k <= 7; k += 1) {
    const top = Math.round(31 + k * 0.5);
    const end = 36 + k;
    for (const [x, ramp] of [[16 - k, [VIOLET.h, VIOLET.l, VIOLET.m]], [32 + k, [VIOLET.l, VIOLET.m, VIOLET.d]]]) {
      for (let y = top; y <= end; y += 1) plot(g, x, y, y === top ? ramp[0] : y >= end - 1 ? ramp[2] : ramp[1]);
    }
  }
  rect(g, 9, 36, 1, 8, GOLD.l);
  rect(g, 39, 36, 1, 8, GOLD.m);
  ball(g, 7, 39, 2.5, 2.5, SKIN);
  ball(g, 41.5, 40, 2.5, 2.5, SKIN);
  ball(g, 41.5, 33, 3, 4, ember);
  plot(g, 41, 27, ember.l);
  plot(g, 42, 28, ember.h);
  plot(g, 40, 31, WHITE);
  ball(g, 24, 22, 8, 8, SKIN);
  rect(g, 15, 18, 3, 7, SILVER.l);
  rect(g, 15, 25, 2, 2, SILVER.m);
  rect(g, 31, 18, 3, 7, SILVER.m);
  rect(g, 32, 25, 2, 2, SILVER.d);
  rect(g, 20, 30, 9, 2, GOLD.m);
  rect(g, 20, 30, 5, 1, GOLD.h);
  face(g, 24, 21);
  const cone = [1, 1, 2, 2, 3, 4, 4, 5, 6, 7, 7, 8];
  const lean = (i) => Math.round((11 - i) * 0.5);
  rect(g, 30, 3, 3, 2, VIOLET.m);
  rect(g, 32, 4, 3, 3, VIOLET.d);
  ball(g, 35.5, 8, 1.6, 1.6, GOLD);
  stack(g, 24, 2, cone, VIOLET, lean);
  for (const i of [10, 11]) {
    for (let x = 24 + lean(i) - cone[i]; x <= 24 + lean(i) + cone[i]; x += 1) plot(g, x, 2 + i, x < 24 ? GOLD.h : x < 29 ? GOLD.l : GOLD.m);
  }
  stack(g, 24, 14, [11, 14, 15], VIOLET);
  rect(g, 11, 17, 27, 1, VIOLET.d);
  for (const [x, y] of [[23, 7], [22, 8], [23, 8], [24, 8], [23, 9]]) plot(g, x, y, GOLD.h);
}

function archer(g) {
  for (const [x, top, c] of [[34, 12, RED.l], [37, 10, WHITE], [40, 13, RED.l]]) {
    rect(g, x, top + 4, 1, 7, WOOD.l);
    rect(g, x - 1, top, 3, 4, c);
    plot(g, x, top, null);
  }
  block(g, 33, 20, 9, 15, LEATHER);
  rect(g, 33, 22, 9, 1, GOLD.m);
  for (let y = 8; y <= 56; y += 1) {
    const t = (y - 32) / 24;
    const x = 3 + Math.round(6 * t * t);
    plot(g, x, y, WOOD.l);
    plot(g, x + 1, y, WOOD.m);
  }
  rect(g, 9, 7, 2, 2, GOLD.l);
  rect(g, 9, 56, 2, 2, GOLD.m);
  legs(g, CHESTNUT, LEATHER, 51);
  rect(g, 15, 51, 8, 2, LEATHER.h);
  rect(g, 25, 51, 8, 2, LEATHER.l);
  stack(g, 24, 29, [7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 10, 10, 10, 10], LEAF);
  for (let x = 14; x <= 34; x += 1) if ((x + 2) % 4 < 2) plot(g, x, 48, x < 24 ? LEAF.m : LEAF.d);
  for (let k = 0; k <= 13; k += 1) {
    plot(g, 31 - k, 30 + Math.round(k * 0.75), LEATHER.l);
    plot(g, 31 - k, 31 + Math.round(k * 0.75), LEATHER.d);
  }
  belt(g, 16, 40, 17);
  block(g, 8, 31, 9, 5, LEAF);
  block(g, 6, 31, 4, 5, LEATHER);
  ball(g, 4, 33, 2.5, 2.5, SKIN);
  block(g, 32, 31, 5, 8, LEAF);
  block(g, 32, 38, 5, 4, LEATHER);
  ball(g, 34, 44, 3, 3, SKIN);
  stack(g, 24, 28, [10, 11, 12, 12, 11], HOOD);
  for (let x = 13; x <= 35; x += 1) if (x % 4 < 2) plot(g, x, 33, x < 24 ? HOOD.m : HOOD.d);
  rect(g, 27, 8, 5, 3, HOOD.l);
  rect(g, 30, 6, 4, 3, HOOD.m);
  rect(g, 33, 5, 2, 3, HOOD.d);
  ball(g, 24, 19, 10, 10, HOOD);
  ball(g, 24, 20, 8, 8, { h: HOOD.d, l: HOOD.d, m: HOOD.d, d: [14, 40, 36] });
  ball(g, 24, 21, 7, 7, SKIN);
  rect(g, 20, 14, 9, 1, AUBURN.l);
  rect(g, 18, 15, 13, 1, AUBURN.l);
  rect(g, 25, 15, 6, 1, AUBURN.m);
  for (const x of [17, 18, 19, 22, 23, 27, 28, 30, 31]) plot(g, x, 16, x < 24 ? AUBURN.l : AUBURN.m);
  for (const x of [17, 18, 31]) plot(g, x, 17, AUBURN.m);
  face(g, 24, 20);
  return (done) => {
    for (let y = 9; y <= 55; y += 1) if (!done[y][11]) done[y][11] = [232, 228, 210];
  };
}

const HEROES = { warrior, tank, mage, archer };

export function heroGrid(id) {
  const draw = HEROES[id];
  if (!draw) return null;
  const g = blank();
  const after = draw(g);
  outline(g);
  if (after) after(g);
  return g;
}
