/** Three cast directions. Hard pixels, upper-left light, gear overlapping the body. */

export const FRAME = { w: 48, h: 64 };
const INK = [14, 10, 12];

function blank() {
  return Array.from({ length: FRAME.h }, () => Array(FRAME.w).fill(null));
}

function plot(g, x, y, c) {
  x = Math.trunc(x);
  y = Math.trunc(y);
  if (!c || y < 0 || x < 0 || y >= g.length || x >= g[0].length) return;
  g[y][x] = c;
}

function rect(g, x, y, w, h, c) {
  for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) plot(g, x + xx, y + yy, c);
}

function outline(g) {
  const add = [];
  for (let y = 0; y < g.length; y += 1) {
    for (let x = 0; x < g[0].length; x += 1) {
      if (g[y][x]) continue;
      for (const [dy, dx] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const yy = y + dy;
        const xx = x + dx;
        if (g[yy]?.[xx]) {
          add.push([x, y]);
          break;
        }
      }
    }
  }
  for (const [x, y] of add) g[y][x] = INK;
}

function shade(x, cx, ramp, hi = false) {
  if (hi && x < cx - 1) return ramp.h;
  if (x < cx - 1) return ramp.l;
  if (x > cx + 1) return ramp.d;
  return ramp.m;
}

function profile(g, cx, top, halves, ramp, paint) {
  halves.forEach((hw, i) => {
    for (let x = cx - hw; x <= cx + hw; x += 1) {
      plot(g, x, top + i, paint ? paint(x, top + i, i, hw) : shade(x, cx, ramp, i < 2));
    }
  });
}

function limb(g, x, y, w, h, ramp) {
  rect(g, x, y, w, h, ramp.m);
  rect(g, x, y, 1, h, ramp.l);
  rect(g, x + w - 1, y, 1, h, ramp.d);
  rect(g, x, y, w, 1, ramp.h);
}

function hand(g, x, y, ramp) {
  rect(g, x, y, 5, 4, ramp.m);
  rect(g, x, y, 5, 1, ramp.h);
  plot(g, x + 1, y + 2, ramp.d);
  plot(g, x + 3, y + 2, ramp.d);
}

function legs(g, x, y, h, ramp) {
  limb(g, x, y, 6, h, ramp);
  limb(g, x + 9, y, 6, h, ramp);
  rect(g, x + 1, y + h - 4, 4, 3, ramp.h);
  rect(g, x + 10, y + h - 4, 4, 3, ramp.l);
}

function boots(g, x, y) {
  const m = [62, 46, 38];
  const l = [96, 74, 58];
  const d = [32, 22, 18];
  rect(g, x, y, 7, 5, m);
  rect(g, x, y, 1, 4, l);
  rect(g, x, y + 4, 7, 1, d);
  rect(g, x + 9, y, 7, 5, m);
  rect(g, x + 9, y, 1, 4, l);
  rect(g, x + 9, y + 4, 7, 1, d);
}

function sword(g, x, y, len, metal, gold) {
  plot(g, x, y, metal.h);
  plot(g, x + 1, y + 1, metal.h);
  rect(g, x, y + 2, 2, len, metal.l);
  rect(g, x + 1, y + 2, 1, len, metal.d);
  rect(g, x - 3, y + len, 8, 2, gold.m);
  rect(g, x - 3, y + len, 8, 1, gold.h);
  rect(g, x, y + len + 2, 2, 4, [96, 58, 36]);
  rect(g, x - 1, y + len + 6, 4, 3, gold.m);
  plot(g, x, y + len + 6, gold.h);
}

function staff(g, x, y, wood, orb) {
  rect(g, x, y + 8, 2, 48, wood.m);
  rect(g, x, y + 8, 1, 48, wood.l);
  for (let i = 0; i < 9; i += 1) {
    const hw = [1, 2, 3, 4, 4, 4, 3, 2, 1][i];
    for (let dx = -hw; dx <= hw; dx += 1) {
      let c = orb.l;
      if (dx === -1 && i === 3) c = [255, 255, 255];
      else if (dx < 0) c = orb.h;
      else if (dx > 1) c = orb.d;
      plot(g, x + dx, y + i, c);
    }
  }
  plot(g, x - 5, y + 4, orb.h);
  plot(g, x + 5, y + 5, orb.l);
}

function bow(g, x, y, h, wood, cord) {
  const stringX = x + 8;
  for (let i = 0; i < h; i += 1) {
    const bend = Math.round(Math.sin((i / (h - 1)) * Math.PI) * 6);
    const woodX = stringX - bend;
    plot(g, woodX, y + i, wood.l);
    plot(g, woodX - 1, y + i, wood.d);
    plot(g, stringX, y + i, cord);
  }
  const mid = y + Math.floor(h / 2);
  const head = x;
  const nock = stringX - 1;
  for (let ax = head + 3; ax <= nock; ax += 1) plot(g, ax, mid, [214, 186, 130]);
  plot(g, head, mid, [176, 48, 42]);
  plot(g, head + 1, mid - 1, [176, 48, 42]);
  plot(g, head + 1, mid + 1, [176, 48, 42]);
  plot(g, head + 2, mid, [176, 48, 42]);
  plot(g, nock, mid - 1, [236, 226, 200]);
  plot(g, nock, mid + 1, [236, 226, 200]);
}

function visor(g, cx, y, ramp) {
  rect(g, cx - 5, y, 11, 5, [10, 12, 16]);
  rect(g, cx - 1, y, 2, 5, [10, 12, 16]);
  rect(g, cx - 6, y, 12, 1, ramp.d);
  rect(g, cx - 5, y + 1, 4, 1, [150, 160, 172]);
  plot(g, cx - 4, y + 1, [220, 226, 234]);
}

function greathelm(g, cx, top, ramp, crest) {
  profile(g, cx, top, [2, 4, 6, 7, 8, 8, 8, 8, 8, 8, 7, 6], ramp);
  if (crest) {
    rect(g, cx - 1, top - 6, 2, 7, crest.m);
    rect(g, cx - 2, top - 5, 1, 4, crest.h);
    plot(g, cx + 1, top - 4, crest.d);
  }
  visor(g, cx, top + 6, ramp);
  rect(g, cx - 5, top + 12, 11, 3, ramp.d);
  rect(g, cx - 4, top + 12, 3, 1, ramp.l);
}

function horned(g, cx, top, ramp) {
  greathelm(g, cx, top + 2, ramp, null);
  rect(g, cx - 10, top + 4, 2, 7, ramp.d);
  rect(g, cx + 8, top + 4, 2, 7, ramp.d);
  plot(g, cx - 11, top + 3, ramp.m);
  plot(g, cx - 10, top + 2, ramp.l);
  plot(g, cx + 10, top + 3, ramp.m);
  plot(g, cx + 9, top + 2, ramp.l);
}

function kettle(g, cx, top, ramp) {
  profile(g, cx, top, [2, 4, 5, 6, 6, 5], ramp);
  rect(g, cx - 11, top + 5, 23, 3, ramp.m);
  rect(g, cx - 11, top + 5, 23, 1, ramp.h);
  rect(g, cx - 11, top + 7, 23, 1, ramp.d);
  rect(g, cx - 4, top + 8, 8, 3, [10, 12, 16]);
  plot(g, cx - 3, top + 8, [190, 198, 208]);
}

function openFace(g, cx, top, ramp, skin, { plume = null, beard = null, nasal = false } = {}) {
  profile(g, cx, top, [3, 5, 6, 7, 7], ramp);
  if (plume) {
    rect(g, cx - 1, top - 7, 2, 8, plume.m);
    rect(g, cx - 2, top - 6, 1, 5, plume.h);
  }
  profile(g, cx, top + 5, [6, 6, 6, 6, 5, 5, 4, 3], skin);
  rect(g, cx - 7, top + 6, 2, 5, ramp.m);
  rect(g, cx + 5, top + 6, 2, 5, ramp.d);
  rect(g, cx - 4, top + 8, 2, 2, [250, 246, 240]);
  rect(g, cx + 2, top + 8, 2, 2, [250, 246, 240]);
  plot(g, cx - 3, top + 9, [32, 22, 20]);
  plot(g, cx + 3, top + 9, [32, 22, 20]);
  plot(g, cx - 4, top + 8, [255, 255, 255]);
  plot(g, cx + 2, top + 8, [255, 255, 255]);
  plot(g, cx, top + 10, skin.d);
  rect(g, cx - 2, top + 11, 4, 1, [156, 82, 74]);
  if (nasal) rect(g, cx - 1, top + 5, 2, 6, ramp.l);
  if (beard) {
    rect(g, cx - 4, top + 12, 8, 3, beard);
    rect(g, cx - 3, top + 15, 6, 2, beard);
  }
}

function hat(g, cx, top, cloth, band) {
  const halves = [0, 1, 1, 2, 2, 3, 4, 5, 6, 7];
  halves.forEach((hw, i) => {
    for (let x = cx - hw; x <= cx + hw; x += 1) plot(g, x, top + i, shade(x, cx, cloth, i < 3));
  });
  rect(g, cx - 10, top + 10, 21, 3, cloth.m);
  rect(g, cx - 10, top + 10, 21, 1, band.h);
  rect(g, cx - 10, top + 12, 21, 1, cloth.d);
  plot(g, cx, top, cloth.h);
}

function hoodWrap(g, cx, top, cloth, face) {
  profile(g, cx, top, [5, 7, 8, 8, 8, 7, 7], cloth);
  rect(g, cx - 8, top + 5, 3, 8, cloth.d);
  rect(g, cx + 6, top + 5, 3, 9, cloth.m);
  rect(g, cx - 7, top + 1, 3, 3, cloth.h);
  if (face === "mage") {
    const skin = { h: [255, 236, 228], l: [240, 206, 190], m: [214, 170, 156], d: [160, 112, 104] };
    profile(g, cx, top + 6, [3, 4, 5, 5, 5, 5, 4, 4, 3], skin);
    rect(g, cx - 3, top + 9, 2, 2, [236, 242, 255]);
    rect(g, cx + 2, top + 9, 2, 2, [236, 242, 255]);
    plot(g, cx - 2, top + 10, [28, 36, 84]);
    plot(g, cx + 3, top + 10, [28, 36, 84]);
    plot(g, cx - 3, top + 9, [255, 255, 255]);
    plot(g, cx + 2, top + 9, [255, 255, 255]);
    plot(g, cx, top + 12, skin.d);
    rect(g, cx - 2, top + 13, 4, 1, [168, 96, 96]);
    rect(g, cx - 2, top + 15, 4, 4, skin.m);
  } else if (face === "pale") {
    profile(g, cx, top + 7, [3, 4, 4, 4, 3, 3], { h: [236, 232, 250], l: [206, 200, 228], m: [166, 160, 196], d: [110, 104, 140] });
    rect(g, cx - 2, top + 9, 2, 2, [210, 180, 255]);
    rect(g, cx + 1, top + 9, 2, 2, [210, 180, 255]);
    plot(g, cx - 1, top + 9, [255, 255, 255]);
    plot(g, cx + 2, top + 9, [255, 255, 255]);
    plot(g, cx - 1, top + 10, [70, 30, 110]);
    plot(g, cx + 2, top + 10, [70, 30, 110]);
  } else if (face === "scout") {
    profile(g, cx, top + 6, [3, 4, 5, 5, 4, 4, 3], { h: [255, 224, 196], l: [228, 180, 146], m: [186, 132, 100], d: [130, 84, 64] });
    rect(g, cx - 3, top + 8, 2, 2, [250, 246, 240]);
    rect(g, cx + 2, top + 8, 2, 2, [250, 246, 240]);
    plot(g, cx - 2, top + 9, [36, 22, 18]);
    plot(g, cx + 3, top + 9, [36, 22, 18]);
    plot(g, cx - 3, top + 8, [255, 255, 255]);
    plot(g, cx, top + 11, [150, 90, 70]);
    rect(g, cx - 2, top + 12, 3, 1, [130, 70, 60]);
  }
}

function cuirass(g, cx, top, metal, cloth) {
  const halves = [12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 8, 9, 9, 8];
  profile(g, cx, top, halves, metal, (x, _y, i, hw) => {
    if (cloth && Math.abs(x - cx) <= 1 && i > 2 && i < 11) return cloth;
    if (i < 2 && x < cx) return metal.h;
    return shade(x, cx, metal, false);
  });
  rect(g, cx - 1, top + 2, 2, 8, metal.h);
  plot(g, cx - 6, top + 3, metal.h);
  plot(g, cx + 6, top + 3, metal.l);
}

function tabard(g, cx, top, cloth, trim) {
  const halves = [8, 8, 8, 7, 7, 7, 7, 8, 8, 7, 6];
  profile(g, cx, top, halves, cloth, (x, _y, i) => {
    if (trim && Math.abs(x - cx) <= 1) return trim;
    if (i > 8) return cloth.d;
    return shade(x, cx, cloth, i < 1);
  });
}

function sleeve(g, x, y, w, h, ramp, side) {
  for (let i = 0; i < h; i += 1) {
    const shrink = i > h - 5 ? 1 : 0;
    const ww = w - shrink;
    const xx = side === "l" ? x + shrink : x;
    rect(g, xx, y + i, ww, 1, i === 0 ? ramp.h : side === "l" ? ramp.l : ramp.m);
    plot(g, side === "l" ? xx : xx + ww - 1, y + i, side === "l" ? ramp.h : ramp.d);
  }
}

function robe(g, cx, top, hem, cloth, trim) {
  for (let y = top; y <= hem; y += 1) {
    const t = (y - top) / (hem - top);
    const half = 7 + Math.round(t * 8);
    for (let x = cx - half; x <= cx + half; x += 1) {
      let c = shade(x, cx, cloth, y < top + 3);
      if (trim && Math.abs(x - cx) <= 1 && y < hem - 2) c = trim;
      if (y > hem - 3) c = trim || cloth.d;
      plot(g, x, y, c);
    }
  }
}

function cape(g, cx, top, hem, ramp) {
  for (let y = top; y <= hem; y += 1) {
    const half = 11 + Math.floor((y - top) / 5);
    plot(g, cx - half, y, ramp.l);
    plot(g, cx - half + 1, y, ramp.m);
    plot(g, cx + half - 1, y, ramp.m);
    plot(g, cx + half, y, ramp.d);
  }
}

function kite(g, x, y, face, rim, mark) {
  const w = 18;
  const h = 36;
  const mid = x + 9;
  for (let row = 0; row < h; row += 1) {
    const t = row / (h - 1);
    const half = t < 0.62 ? 9 : Math.max(1, Math.round(9 * (1 - (t - 0.62) / 0.38)));
    for (let col = mid - half; col <= mid + half; col += 1) {
      const edge = col <= mid - half + 1 || col >= mid + half - 1 || row < 2 || row > h - 3;
      plot(g, col, y + row, edge ? (col < mid ? rim.l : rim.d) : shade(col, mid, face, row < 8));
    }
  }
  rect(g, mid - 1, y + 7, 2, 14, mark);
  rect(g, mid - 5, y + 12, 10, 2, mark);
  plot(g, x + 3, y + 3, rim.h);
}

function tower(g, x, y, face, rim) {
  rect(g, x, y, 18, 40, face.m);
  rect(g, x, y, 18, 2, rim.h);
  rect(g, x, y, 2, 40, rim.l);
  rect(g, x + 16, y, 2, 40, rim.d);
  rect(g, x, y + 37, 18, 3, rim.d);
  rect(g, x + 8, y + 4, 2, 30, rim.l);
  profile(g, x + 9, y + 14, [2, 3, 4, 4, 4, 3, 2], rim);
  for (const [px, py] of [[3, 5], [14, 5], [3, 34], [14, 34]]) plot(g, x + px, y + py, rim.h);
}

function roundShield(g, cx, cy, face, rim) {
  for (let y = cy - 12; y <= cy + 12; y += 1) {
    for (let x = cx - 12; x <= cx + 12; x += 1) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > 12) continue;
      if (d > 10.2) plot(g, x, y, x < cx ? rim.l : rim.d);
      else plot(g, x, y, shade(x, cx, face, y < cy - 2));
    }
  }
  profile(g, cx, cy - 3, [1, 2, 3, 2, 1], rim);
  plot(g, cx - 7, cy - 7, rim.h);
}

function finish(draw) {
  const g = blank();
  draw(g);
  outline(g);
  return g;
}

const STEEL = { h: [238, 242, 248], l: [188, 198, 212], m: [126, 136, 152], d: [68, 76, 92] };
const IRON = { h: [176, 180, 190], l: [120, 124, 136], m: [72, 76, 88], d: [38, 40, 50] };
const GOLD = { h: [255, 236, 180], l: [232, 186, 70], m: [168, 114, 32], d: [104, 66, 16] };
const RED = { h: [240, 132, 122], l: [190, 58, 64], m: [140, 32, 44], d: [88, 18, 28] };
const WINE = { h: [176, 84, 96], l: [128, 42, 58], m: [86, 24, 40], d: [48, 12, 24] };
const BLUE = { h: [156, 198, 236], l: [72, 124, 184], m: [36, 74, 128], d: [18, 40, 78] };
const TEAL = { h: [156, 214, 200], l: [52, 128, 122], m: [26, 76, 78], d: [14, 42, 46] };
const ROBEblue = { h: [96, 104, 160], l: [46, 50, 96], m: [24, 26, 58], d: [12, 12, 32] };
const NIGHT = { h: [72, 64, 112], l: [36, 28, 64], m: [18, 14, 38], d: [8, 6, 18] };
const PINE = { h: [156, 198, 124], l: [62, 118, 72], m: [32, 72, 44], d: [16, 40, 26] };
const LEATHER = { h: [198, 152, 98], l: [148, 98, 56], m: [102, 66, 38], d: [62, 38, 24] };
const SKIN = { h: [255, 226, 206], l: [236, 190, 162], m: [200, 146, 118], d: [150, 98, 78] };
const WOOD = { h: [186, 138, 84], l: [136, 88, 48], m: [96, 60, 34], d: [58, 36, 22] };
const ORB = { h: [236, 244, 255], l: [156, 186, 255], m: [86, 118, 220], d: [36, 52, 130] };
const VIOLET = { h: [230, 200, 255], l: [168, 110, 220], m: [104, 52, 160], d: [52, 18, 90] };

function knightBody(g, cx, metal, cloth, trim) {
  cuirass(g, cx, 26, metal, null);
  if (cloth) tabard(g, cx, 30, cloth, trim);
  rect(g, cx - 8, 40, 17, 2, trim || GOLD.m);
  rect(g, cx - 2, 40, 4, 2, GOLD.h);
  sleeve(g, cx - 16, 28, 6, 12, metal, "l");
  sleeve(g, cx + 11, 28, 6, 12, metal, "r");
  hand(g, cx - 16, 38, metal);
  hand(g, cx + 12, 38, metal);
  legs(g, cx - 8, 42, 12, metal);
  boots(g, cx - 9, 54);
}

function bannerWarrior(g) {
  greathelm(g, 22, 8, STEEL, RED);
  rect(g, 19, 22, 7, 4, STEEL.d);
  knightBody(g, 22, STEEL, RED, GOLD.l);
  sword(g, 36, 22, 16, STEEL, GOLD);
  hand(g, 34, 38, STEEL);
}

function bannerTank(g) {
  kettle(g, 31, 8, STEEL);
  rect(g, 28, 20, 7, 4, STEEL.m);
  knightBody(g, 31, STEEL, TEAL, GOLD.m);
  kite(g, 2, 18, BLUE, STEEL, GOLD.l);
  hand(g, 16, 40, STEEL);
}

function bannerMage(g) {
  hat(g, 27, 1, ROBEblue, GOLD);
  hoodWrap(g, 27, 14, ROBEblue, "mage");
  sleeve(g, 12, 30, 7, 14, ROBEblue, "l");
  sleeve(g, 34, 30, 7, 14, ROBEblue, "r");
  robe(g, 27, 34, 58, ROBEblue, GOLD.m);
  staff(g, 8, 2, WOOD, ORB);
  hand(g, 6, 40, SKIN);
}

function bannerArcher(g) {
  hoodWrap(g, 26, 6, PINE, "scout");
  rect(g, 18, 24, 16, 3, LEATHER.d);
  cuirass(g, 26, 26, LEATHER, null);
  rect(g, 20, 38, 13, 2, [48, 32, 24]);
  sleeve(g, 12, 28, 5, 12, PINE, "l");
  sleeve(g, 34, 28, 5, 12, LEATHER, "r");
  legs(g, 19, 42, 12, PINE);
  boots(g, 18, 54);
  bow(g, 4, 14, 36, WOOD, [232, 222, 196]);
  hand(g, 8, 30, SKIN);
  hand(g, 34, 36, SKIN);
  rect(g, 34, 24, 4, 9, LEATHER.d);
  rect(g, 35, 20, 1, 5, [236, 226, 200]);
  rect(g, 37, 20, 1, 5, RED.l);
}

function relicWarrior(g) {
  greathelm(g, 22, 8, IRON, null);
  rect(g, 20, 6, 4, 3, GOLD.m);
  rect(g, 19, 22, 7, 3, IRON.d);
  knightBody(g, 22, IRON, null, GOLD.d);
  for (const [x, y] of [[14, 30], [28, 30], [14, 36], [28, 36]]) plot(g, x, y, GOLD.l);
  sword(g, 37, 20, 18, IRON, GOLD);
  hand(g, 35, 38, IRON);
}

function relicTank(g) {
  horned(g, 31, 6, IRON);
  rect(g, 28, 24, 7, 3, IRON.m);
  knightBody(g, 31, IRON, null, IRON.d);
  plot(g, 26, 32, GOLD.m);
  plot(g, 35, 32, GOLD.m);
  tower(g, 1, 12, { m: [52, 58, 66], l: [80, 86, 96], d: [32, 36, 42], h: [140, 146, 156] }, IRON);
  hand(g, 15, 38, IRON);
}

function relicMage(g) {
  robe(g, 28, 24, 58, NIGHT, VIOLET.m);
  sleeve(g, 15, 24, 7, 16, NIGHT, "l");
  sleeve(g, 34, 24, 7, 16, NIGHT, "r");
  for (let y = 16; y <= 30; y += 1) {
    const half = 5 + Math.floor((y - 16) / 3);
    for (let x = 28 - half; x <= 28 + half; x += 1) plot(g, x, y, shade(x, 28, NIGHT, y < 18));
  }
  hoodWrap(g, 28, 4, NIGHT, "pale");
  rect(g, 22, 8, 13, 1, GOLD.d);
  plot(g, 28, 7, VIOLET.h);
  staff(g, 7, 1, { h: [110, 100, 130], l: [70, 64, 90], m: [40, 36, 56], d: [22, 18, 32] }, VIOLET);
  hand(g, 5, 40, { h: [200, 190, 220], l: [160, 150, 186], m: [120, 110, 146], d: [80, 72, 100] });
}

function relicArcher(g) {
  profile(g, 27, 6, [3, 5, 6, 6, 5], LEATHER);
  rect(g, 21, 11, 13, 2, [36, 28, 22]);
  hoodWrap(g, 27, 12, { h: [90, 78, 58], l: [60, 50, 38], m: [40, 34, 28], d: [22, 18, 16] }, "scout");
  cuirass(g, 27, 26, LEATHER, null);
  for (const x of [21, 27, 33]) plot(g, x, 30, IRON.l);
  sleeve(g, 14, 28, 5, 12, LEATHER, "l");
  sleeve(g, 35, 28, 5, 12, LEATHER, "r");
  legs(g, 20, 42, 12, { h: [70, 60, 48], l: [52, 44, 36], m: [36, 30, 26], d: [22, 18, 16] });
  boots(g, 19, 54);
  bow(g, 4, 16, 34, WOOD, [200, 190, 170]);
  hand(g, 8, 32, SKIN);
}

function chronicleWarrior(g) {
  cape(g, 22, 24, 56, WINE);
  openFace(g, 22, 8, STEEL, SKIN, { plume: RED, nasal: true });
  rect(g, 19, 24, 7, 3, STEEL.m);
  knightBody(g, 22, STEEL, RED, GOLD.l);
  sword(g, 36, 24, 14, STEEL, GOLD);
  hand(g, 34, 38, STEEL);
}

function chronicleTank(g) {
  openFace(g, 30, 6, STEEL, SKIN, { beard: [96, 72, 52] });
  knightBody(g, 30, STEEL, null, LEATHER.d);
  roundShield(g, 11, 36, BLUE, GOLD);
  hand(g, 18, 40, STEEL);
}

function chronicleMage(g) {
  cape(g, 28, 22, 58, ROBEblue);
  hoodWrap(g, 28, 8, ROBEblue, "mage");
  rect(g, 22, 16, 4, 8, [232, 236, 246]);
  rect(g, 33, 18, 3, 6, [200, 206, 220]);
  plot(g, 28, 20, GOLD.h);
  plot(g, 27, 21, GOLD.m);
  plot(g, 29, 21, GOLD.m);
  sleeve(g, 14, 30, 6, 14, ROBEblue, "l");
  sleeve(g, 34, 30, 6, 14, ROBEblue, "r");
  robe(g, 28, 32, 58, { h: [78, 86, 140], l: [44, 48, 100], m: [26, 28, 68], d: [14, 16, 40] }, GOLD.m);
  rect(g, 22, 34, 12, 2, GOLD.l);
  staff(g, 7, 0, WOOD, ORB);
  hand(g, 5, 40, PALE);
}

const PALE = { h: [255, 246, 242], l: [236, 220, 216], m: [206, 184, 180], d: [160, 136, 134] };

function chronicleArcher(g) {
  cape(g, 26, 22, 52, PINE);
  plot(g, 33, 3, RED.l);
  plot(g, 34, 5, GOLD.h);
  plot(g, 32, 6, PINE.d);
  profile(g, 26, 4, [2, 4, 5, 6], PINE);
  hoodWrap(g, 26, 10, PINE, "scout");
  cuirass(g, 26, 26, { h: [140, 168, 110], l: [78, 112, 70], m: [48, 74, 48], d: [28, 46, 30] }, null);
  rect(g, 20, 38, 13, 2, LEATHER.m);
  sleeve(g, 13, 28, 5, 12, LEATHER, "l");
  sleeve(g, 34, 28, 5, 12, PINE, "r");
  legs(g, 19, 42, 12, LEATHER);
  boots(g, 18, 54);
  bow(g, 0, 14, 36, WOOD, [236, 226, 204]);
  hand(g, 3, 30, SKIN);
  hand(g, 34, 36, SKIN);
  rect(g, 34, 22, 3, 8, LEATHER.d);
  plot(g, 35, 20, [240, 226, 190]);
}

export const STYLES = [
  {
    id: "banner",
    name: "Banner",
    blurb: "Polished steel, a red tabard, and a gold cross on a tall kite shield.",
    draw: {
      warrior: () => finish(bannerWarrior),
      tank: () => finish(bannerTank),
      mage: () => finish(bannerMage),
      archer: () => finish(bannerArcher),
    },
  },
  {
    id: "relic",
    name: "Relic",
    blurb: "Blackened iron, a horned helm, and a shield tall enough to hide the body.",
    draw: {
      warrior: () => finish(relicWarrior),
      tank: () => finish(relicTank),
      mage: () => finish(relicMage),
      archer: () => finish(relicArcher),
    },
  },
  {
    id: "chronicle",
    name: "Chronicle",
    blurb: "Open faces and capes. The mage has white hair, a pale eye, and a tall staff.",
    draw: {
      warrior: () => finish(chronicleWarrior),
      tank: () => finish(chronicleTank),
      mage: () => finish(chronicleMage),
      archer: () => finish(chronicleArcher),
    },
  },
];

export const CLASSES = [
  { id: "warrior", name: "Warrior" },
  { id: "tank", name: "Tank" },
  { id: "mage", name: "Mage" },
  { id: "archer", name: "Archer" },
];

const RAG = { h: [150, 112, 78], l: [104, 72, 50], m: [68, 44, 32], d: [36, 22, 18] };
const ASH = { h: [96, 52, 52], l: [64, 28, 34], m: [36, 14, 20], d: [18, 8, 12] };
const EMBER = { h: [255, 214, 140], l: [255, 132, 42], m: [196, 64, 20], d: [110, 28, 14] };
const HIDE = { h: [232, 196, 164], l: [196, 146, 114], m: [150, 102, 78], d: [102, 64, 48] };
const VENOM = { h: [86, 140, 96], l: [36, 78, 52], m: [16, 42, 32], d: [8, 20, 16] };
const NIGHTIRON = { h: [90, 86, 80], l: [48, 46, 44], m: [26, 24, 24], d: [12, 12, 14] };

function bald(g, cx, top, skin, beard) {
  profile(g, cx, top, [3, 5, 7, 8, 8, 7, 7, 6, 5], skin);
  rect(g, cx - 3, top + 4, 2, 2, [250, 246, 240]);
  rect(g, cx + 2, top + 4, 2, 2, [250, 246, 240]);
  plot(g, cx - 2, top + 5, [40, 24, 20]);
  plot(g, cx + 3, top + 5, [40, 24, 20]);
  plot(g, cx - 3, top + 4, [255, 255, 255]);
  plot(g, cx, top + 7, skin.d);
  rect(g, cx - 2, top + 8, 4, 1, [150, 78, 70]);
  if (beard) {
    rect(g, cx - 5, top + 9, 10, 4, beard);
    rect(g, cx - 3, top + 13, 6, 3, beard);
  }
}

function knife(g, x, y, len) {
  rect(g, x, y, 2, len, STEEL.l);
  rect(g, x, y, 1, len, STEEL.h);
  plot(g, x, y, [255, 255, 255]);
  rect(g, x - 2, y + len, 6, 2, LEATHER.d);
  rect(g, x - 1, y + len + 2, 4, 3, LEATHER.m);
}

function foeRook(g) {
  cape(g, 24, 24, 52, RAG);
  cuirass(g, 24, 28, LEATHER, null);
  sleeve(g, 12, 30, 5, 12, RAG, "l");
  sleeve(g, 32, 30, 5, 12, RAG, "r");
  legs(g, 17, 44, 10, RAG);
  boots(g, 16, 54);
  rect(g, 20, 22, 8, 8, SKIN.d);
  openFace(g, 24, 6, LEATHER, SKIN);
  rect(g, 17, 18, 14, 4, WINE.m);
  rect(g, 17, 18, 14, 1, WINE.h);
  rect(g, 28, 21, 3, 5, WINE.d);
  knife(g, 38, 26, 12);
  hand(g, 35, 38, SKIN);
}

function foeCinder(g) {
  robe(g, 26, 28, 60, ASH, EMBER.m);
  sleeve(g, 12, 26, 7, 16, ASH, "l");
  sleeve(g, 34, 26, 7, 16, ASH, "r");
  for (let y = 16; y <= 32; y += 1) {
    const half = 5 + Math.floor((y - 16) / 3);
    for (let x = 26 - half; x <= 26 + half; x += 1) plot(g, x, y, shade(x, 26, ASH, y < 18));
  }
  hoodWrap(g, 26, 2, ASH, "mage");
  profile(g, 26, 0, [1, 2, 3], ASH);
  plot(g, 26, 0, EMBER.h);
  staff(g, 6, 6, WOOD, EMBER);
  hand(g, 4, 44, SKIN);
}

function foeGore(g) {
  legs(g, 16, 46, 10, RAG);
  boots(g, 15, 56);
  profile(g, 26, 28, [9, 11, 12, 12, 12, 11, 11, 10, 9, 9, 8], HIDE);
  rect(g, 18, 34, 16, 2, RAG.d);
  rect(g, 25, 30, 2, 14, RAG.m);
  limb(g, 8, 30, 7, 14, HIDE);
  limb(g, 36, 30, 7, 14, HIDE);
  rect(g, 40, 8, 5, 30, WOOD.m);
  rect(g, 40, 8, 2, 30, WOOD.l);
  rect(g, 37, 6, 11, 8, WOOD.d);
  rect(g, 37, 6, 11, 2, WOOD.h);
  plot(g, 38, 8, WOOD.l);
  hand(g, 38, 32, HIDE);
  bald(g, 26, 8, HIDE, [72, 48, 36]);
}

function foeAsp(g) {
  cape(g, 24, 22, 56, VENOM);
  cuirass(g, 24, 28, NIGHTIRON, null);
  sleeve(g, 12, 30, 5, 12, VENOM, "l");
  sleeve(g, 32, 30, 5, 12, VENOM, "r");
  legs(g, 17, 44, 10, NIGHTIRON);
  boots(g, 16, 54);
  hoodWrap(g, 24, 4, VENOM, "scout");
  rect(g, 18, 12, 13, 6, [10, 16, 12]);
  rect(g, 19, 13, 3, 2, [120, 230, 90]);
  rect(g, 27, 13, 3, 2, [120, 230, 90]);
  plot(g, 20, 13, [230, 255, 210]);
  plot(g, 28, 13, [230, 255, 210]);
  knife(g, 8, 24, 14);
  knife(g, 38, 24, 14);
  hand(g, 6, 36, SKIN);
  hand(g, 36, 36, SKIN);
}

function foeWarden(g) {
  cape(g, 24, 20, 58, { h: [120, 92, 40], l: [72, 52, 20], m: [40, 28, 12], d: [18, 12, 8] });
  knightBody(g, 24, IRON, null, GOLD.l);
  rect(g, 19, 20, 10, 5, IRON.d);
  greathelm(g, 24, 4, IRON, GOLD);
  rect(g, 18, 16, 12, 2, GOLD.m);
  rect(g, 40, 2, 2, 54, WOOD.m);
  rect(g, 40, 2, 1, 54, WOOD.l);
  rect(g, 33, 6, 8, 7, STEEL.l);
  rect(g, 33, 6, 8, 2, STEEL.h);
  rect(g, 42, 4, 3, 10, GOLD.m);
  plot(g, 34, 8, STEEL.h);
  hand(g, 36, 36, IRON);
}

export function fighterGrid(id) {
  if (id === "warrior") return finish(bannerWarrior);
  if (id === "tank") return finish(relicTank);
  if (id === "mage") return finish(relicMage);
  if (id === "archer") return finish(chronicleArcher);
  if (id === "rook") return finish(foeRook);
  if (id === "cinder") return finish(foeCinder);
  if (id === "gore") return finish(foeGore);
  if (id === "asp") return finish(foeAsp);
  if (id === "warden") return finish(foeWarden);
  return null;
}
