/** Pixel fighters and coins. Same drawings as the contact sheet. */

import { fighterGrid } from "./cast-alts.js?v=110007";
import { creatureGrid } from "./creature-art.js?v=110007";
import { heroGrid } from "./hero-art.js?v=110007";
import { findFoe } from "./foes.js?v=110007";

const W = 32;
const H = 40;
const OC = [22, 14, 12];

const cache = new Map();

function blank(w = W, h = H) {
  return Array.from({ length: h }, () => Array(w).fill(null));
}

function plot(g, x, y, c) {
  x = Math.trunc(x);
  y = Math.trunc(y);
  if (c && y >= 0 && x >= 0 && y < g.length && x < g[0].length) g[y][x] = c;
}

function rect(g, x, y, w, h, c) {
  for (let yy = y; yy < y + h; yy += 1) {
    for (let xx = x; xx < x + w; xx += 1) plot(g, xx, yy, c);
  }
}

function oval(g, cx, cy, rx, ry, c) {
  for (let y = cy - ry; y <= cy + ry; y += 1) {
    for (let x = cx - rx; x <= cx + rx; x += 1) {
      if (rx && ry && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.02) plot(g, x, y, c);
    }
  }
}

function light(c, n) {
  return c.map((v) => Math.min(255, v + n));
}

function outline(g, oc = OC) {
  const add = [];
  const h = g.length;
  const w = g[0].length;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (g[y][x]) continue;
      for (const [dy, dx] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const yy = y + dy;
        const xx = x + dx;
        if (yy >= 0 && xx >= 0 && yy < h && xx < w && g[yy][xx]) {
          add.push([x, y]);
          break;
        }
      }
    }
  }
  for (const [x, y] of add) g[y][x] = oc;
}

function eyes(g, spec) {
  const eye = spec.eye || [250, 248, 242];
  const pupil = spec.pupil || [28, 18, 16];
  rect(g, 12, 11, 3, 3, eye);
  rect(g, 18, 11, 3, 3, eye);
  rect(g, 14, 12, 1, 2, pupil);
  rect(g, 20, 12, 1, 2, pupil);
  plot(g, 12, 11, [255, 255, 255]);
  plot(g, 18, 11, [255, 255, 255]);
  if (spec.paleEye) {
    rect(g, 18, 11, 3, 3, [210, 220, 255]);
    rect(g, 20, 12, 1, 2, [40, 50, 90]);
  }
}

function fighter(spec) {
  const g = blank();
  const { skin, skin2, cloth, cloth2, boot } = spec;
  const hair = spec.hair;
  const bulk = spec.bulk || 0;
  const accent = spec.accent;
  rect(g, 11 - bulk, 31, 4, 6, boot);
  rect(g, 18 + bulk, 31, 4, 6, boot);
  rect(g, 11 - bulk, 31, 1, 6, light(boot, 30));
  rect(g, 18 + bulk, 31, 1, 6, light(boot, 30));
  rect(g, 9 - bulk, 26, 15 + bulk * 2, 6, cloth);
  rect(g, 20, 27, 4 + bulk, 5, cloth2);
  rect(g, 10 - bulk, 19, 13 + bulk * 2, 8, cloth);
  rect(g, 18, 20, 5 + bulk, 7, cloth2);
  if (accent) rect(g, 14, 19, 5, 2, accent);
  rect(g, 6 - bulk, 20, 4, 7, cloth);
  rect(g, 23 + bulk, 20, 4, 7, cloth2);
  rect(g, 6 - bulk, 26, 4, 3, skin);
  rect(g, 23 + bulk, 26, 4, 3, skin2);
  rect(g, 14, 16, 5, 4, skin2);
  oval(g, 16, 11, 7, 6, skin);
  oval(g, 18, 12, 4, 5, skin2);
  oval(g, 14, 10, 4, 4, skin);
  rect(g, 9, 11, 2, 3, skin2);
  rect(g, 22, 11, 2, 3, skin2);
  eyes(g, spec);
  const mouth = spec.mouth || [160, 70, 70];
  if (spec.mouthKind === "smirk") {
    rect(g, 14, 15, 4, 1, mouth);
    plot(g, 18, 14, mouth);
  } else if (spec.mouthKind === "stern") {
    rect(g, 14, 15, 5, 1, [90, 50, 48]);
  } else if (spec.mouthKind === "open") {
    rect(g, 15, 15, 3, 2, [90, 36, 40]);
  } else {
    rect(g, 14, 15, 4, 1, mouth);
  }
  const style = spec.hairStyle || "short";
  if (hair && style !== "bald") {
    if (style === "bob") {
      for (let y = 5; y < 15; y += 1) {
        for (let x = 9; x < 24; x += 1) {
          if ((g[y][x] === skin || g[y][x] === skin2) && (y < 11 || x < 12 || x > 21 || y > 13)) {
            if (y < 12 || x <= 11 || x >= 21) g[y][x] = hair;
          }
        }
      }
      rect(g, 10, 6, 13, 4, hair);
      rect(g, 9, 9, 2, 6, hair);
      rect(g, 22, 9, 2, 5, hair);
      plot(g, 12, 6, light(hair, 40));
      plot(g, 13, 6, light(hair, 40));
    } else if (style === "long") {
      rect(g, 9, 5, 15, 5, hair);
      rect(g, 8, 8, 3, 14, hair);
      rect(g, 22, 8, 3, 16, hair);
      rect(g, 10, 5, 4, 2, light(hair, 36));
    } else if (style === "helmet") {
      rect(g, 9, 4, 15, 6, hair);
      rect(g, 8, 8, 3, 5, hair);
      rect(g, 22, 8, 3, 5, hair);
      rect(g, 11, 4, 4, 2, light(hair, 40));
      rect(g, 11, 10, 11, 1, spec.metal || hair);
    } else if (style === "hood") {
      rect(g, 8, 4, 17, 8, hair);
      rect(g, 7, 8, 3, 10, hair);
      rect(g, 23, 8, 3, 12, hair);
      rect(g, 11, 5, 5, 2, light(hair, 24));
    } else if (style === "bun") {
      rect(g, 10, 6, 13, 4, hair);
      oval(g, 16, 4, 4, 3, hair);
      rect(g, 13, 2, 6, 2, light(hair, 30));
      rect(g, 9, 10, 2, 4, hair);
      rect(g, 22, 10, 2, 3, hair);
    } else if (style === "crown") {
      rect(g, 11, 7, 11, 3, hair);
      rect(g, 10, 9, 2, 3, hair);
      rect(g, 21, 9, 2, 3, hair);
    } else if (style === "cap") {
      rect(g, 10, 6, 13, 4, hair);
      rect(g, 18, 9, 8, 2, hair);
      rect(g, 11, 6, 4, 1, light(hair, 28));
    } else if (style === "messy") {
      rect(g, 9, 5, 14, 5, hair);
      rect(g, 8, 7, 2, 4, hair);
      rect(g, 22, 6, 2, 5, hair);
      plot(g, 12, 4, hair);
      plot(g, 15, 3, hair);
      plot(g, 19, 4, hair);
      rect(g, 12, 5, 3, 1, light(hair, 36));
    } else if (style === "tied") {
      rect(g, 11, 6, 11, 4, hair);
      rect(g, 20, 6, 3, 12, hair);
      rect(g, 22, 16, 2, 6, hair);
      rect(g, 12, 6, 3, 1, light(hair, 30));
    }
  }
  if (spec.beard) {
    rect(g, 12, 14, 9, 4, spec.beard);
    rect(g, 13, 17, 7, 2, spec.beard);
    eyes(g, spec);
  }
  if (spec.scar) {
    plot(g, 13, 12, [180, 90, 80]);
    plot(g, 12, 13, [180, 90, 80]);
  }
  if (spec.beauty) plot(g, 21, 14, [90, 40, 50]);
  if (spec.halo && accent) {
    rect(g, 11, 2, 11, 1, accent);
    plot(g, 10, 3, accent);
    plot(g, 22, 3, accent);
  }
  if (spec.crown && accent) {
    rect(g, 10, 3, 13, 2, accent);
    for (const x of [11, 15, 19]) rect(g, x, 1, 2, 3, accent);
    rect(g, 12, 4, 9, 1, [120, 80, 20]);
  }
  const metal = spec.metal || [210, 214, 220];
  const wood = [110, 68, 40];
  if (spec.prop === "dagger") {
    rect(g, 26, 22, 2, 8, metal);
    rect(g, 25, 28, 4, 2, accent || [200, 160, 60]);
    plot(g, 26, 21, metal);
  } else if (spec.prop === "shield") {
    rect(g, 1, 18, 6, 12, spec.shield || [210, 220, 214]);
    rect(g, 3, 20, 2, 8, metal);
    rect(g, 2, 23, 4, 2, metal);
  } else if (spec.prop === "hammer") {
    rect(g, 26, 16, 4, 4, [70, 74, 80]);
    rect(g, 27, 20, 2, 10, wood);
  } else if (spec.prop === "staff") {
    rect(g, 3, 8, 2, 24, wood);
    oval(g, 4, 7, 3, 3, accent || [200, 200, 240]);
  } else if (spec.prop === "rope") {
    for (let i = 0; i < 14; i += 1) plot(g, 27 + (i % 2), 18 + i, [198, 180, 140]);
  } else if (spec.prop === "bow") {
    for (let y = 16; y < 34; y += 1) plot(g, y < 20 || y > 29 ? 4 : 3, y, wood);
    rect(g, 5, 23, 8, 1, [232, 214, 170]);
    plot(g, 12, 23, [180, 60, 50]);
  }
  if (spec.belt) rect(g, 10 - bulk, 25, 14 + bulk * 2, 2, spec.belt);
  outline(g);
  eyes(g, spec);
  return g;
}

function coinGrid(kind) {
  const g = blank(32, 32);
  if (kind === "edge") {
    for (let y = 6; y < 26; y += 1) {
      const w = y >= 10 && y <= 21 ? 4 : 3;
      const x0 = 16 - Math.floor(w / 2);
      for (let x = x0; x < x0 + w; x += 1) g[y][x] = x < 16 ? [232, 184, 70] : [160, 100, 28];
      g[y][x0] = [90, 58, 16];
      g[y][x0 + w - 1] = [90, 58, 16];
    }
    g[6][15] = [255, 236, 170];
    g[6][16] = [255, 236, 170];
    return g;
  }
  const gold = kind === "H";
  const rim = gold ? [120, 72, 18] : [70, 84, 98];
  const mid = gold ? [240, 196, 72] : [214, 224, 232];
  const hi = gold ? [255, 236, 180] : [255, 255, 255];
  const shade = gold ? [176, 120, 32] : [140, 156, 170];
  for (let y = 0; y < 32; y += 1) {
    for (let x = 0; x < 32; x += 1) {
      const dx = x - 15.5;
      const dy = y - 15.5;
      const d = Math.hypot(dx, dy);
      if (d <= 14.2) g[y][x] = dx > 3 || dy > 4 ? shade : mid;
      if (d <= 11.4) g[y][x] = mid;
      if (d <= 11.4 && dx < -2 && dy < -2) g[y][x] = hi;
      if (d > 12.2 && d <= 14.2) g[y][x] = rim;
    }
  }
  const mark = gold ? [92, 52, 16] : [48, 60, 74];
  if (gold) {
    rect(g, 11, 9, 2, 4, mark);
    rect(g, 15, 7, 2, 6, mark);
    rect(g, 19, 9, 2, 4, mark);
    rect(g, 10, 13, 12, 3, mark);
    plot(g, 12, 14, hi);
    plot(g, 16, 14, hi);
    plot(g, 20, 14, hi);
  } else {
    for (let y = 8; y < 24; y += 1) {
      for (let x = 10; x < 22; x += 1) {
        if ((x - 16) ** 2 + (y - 16) ** 2 <= 36 && (x - 19) ** 2 + (y - 15) ** 2 >= 22) g[y][x] = mark;
      }
    }
  }
  return g;
}

const CAST = {
  warrior: { name: "Warrior", skin: [240, 196, 168], skin2: [208, 150, 124], hair: [28, 16, 20], hairStyle: "bob", cloth: [196, 56, 64], cloth2: [128, 32, 44], boot: [42, 24, 22], accent: [240, 193, 75], mouthKind: "smirk", scar: true, prop: "dagger", belt: [240, 193, 75] },
  tank: { name: "Tank", skin: [214, 164, 128], skin2: [176, 124, 96], hair: [196, 206, 200], hairStyle: "helmet", cloth: [32, 78, 76], cloth2: [20, 48, 50], boot: [28, 32, 34], accent: [214, 196, 140], metal: [168, 176, 170], mouthKind: "stern", prop: "shield", shield: [214, 228, 220], belt: [214, 196, 140], bulk: 1 },
  mage: { name: "Mage", skin: [232, 214, 204], skin2: [196, 170, 164], hair: [22, 24, 42], hairStyle: "hood", cloth: [26, 28, 48], cloth2: [16, 16, 30], boot: [16, 16, 24], accent: [190, 204, 255], eye: [230, 236, 255], pupil: [40, 48, 80], mouthKind: "flat", paleEye: true, prop: "staff" },
  archer: { name: "Archer", skin: [214, 176, 140], skin2: [176, 130, 100], hair: [90, 58, 36], hairStyle: "cap", cloth: [58, 110, 64], cloth2: [36, 72, 44], boot: [48, 36, 28], accent: [220, 180, 90], mouthKind: "flat", prop: "bow", belt: [90, 70, 48] },
  lira: { name: "Lira Vale", skin: [240, 196, 168], skin2: [208, 150, 124], hair: [28, 16, 20], hairStyle: "bob", cloth: [196, 56, 64], cloth2: [128, 32, 44], boot: [42, 24, 22], accent: [240, 193, 75], mouthKind: "smirk", scar: true, prop: "dagger", belt: [240, 193, 75] },
  halden: { name: "Brother Halden", skin: [224, 176, 136], skin2: [190, 140, 104], hairStyle: "bald", beard: [236, 230, 220], cloth: [122, 48, 40], cloth2: [78, 28, 24], boot: [48, 32, 24], accent: [240, 208, 120], mouthKind: "flat", halo: true, belt: [240, 208, 120] },
  vesper: { name: "Vesper Kline", skin: [244, 206, 184], skin2: [214, 160, 140], hair: [42, 22, 64], hairStyle: "long", cloth: [92, 40, 120], cloth2: [58, 24, 78], boot: [36, 20, 40], accent: [230, 196, 110], mouthKind: "smirk", beauty: true, belt: [230, 196, 110] },
  orrin: { name: "Captain Orrin", skin: [214, 164, 128], skin2: [176, 124, 96], hair: [196, 206, 200], hairStyle: "helmet", cloth: [32, 78, 76], cloth2: [20, 48, 50], boot: [28, 32, 34], accent: [214, 196, 140], metal: [168, 176, 170], mouthKind: "stern", prop: "shield", shield: [214, 228, 220], belt: [214, 196, 140], bulk: 1 },
  nyx: { name: "Nyx Solenne", skin: [232, 214, 204], skin2: [196, 170, 164], hair: [22, 24, 42], hairStyle: "hood", cloth: [26, 28, 48], cloth2: [16, 16, 30], boot: [16, 16, 24], accent: [190, 204, 255], eye: [230, 236, 255], pupil: [40, 48, 80], mouthKind: "flat", paleEye: true, prop: "staff" },
  brassa: { name: "Forge-Mother Brassa", skin: [214, 150, 110], skin2: [176, 112, 80], hair: [74, 42, 32], hairStyle: "bun", cloth: [150, 72, 48], cloth2: [96, 48, 36], boot: [48, 32, 24], accent: [220, 140, 60], mouthKind: "flat", prop: "hammer", belt: [70, 48, 36], bulk: 1 },
  cael: { name: "Prince Cael", skin: [240, 208, 176], skin2: [210, 164, 130], hair: [240, 214, 140], hairStyle: "crown", cloth: [244, 240, 232], cloth2: [196, 188, 170], boot: [72, 56, 40], accent: [230, 180, 70], mouthKind: "smirk", crown: true, belt: [230, 180, 70] },
  sable: { name: "Sable Quinn", skin: [200, 150, 120], skin2: [160, 112, 88], hair: [36, 32, 28], hairStyle: "cap", cloth: [44, 56, 62], cloth2: [28, 36, 42], boot: [24, 24, 26], accent: [190, 170, 120], mouthKind: "stern", prop: "rope", belt: [90, 70, 48] },
  pell: { name: "Pell", skin: [244, 206, 180], skin2: [214, 160, 136], hair: [120, 72, 48], hairStyle: "messy", cloth: [70, 110, 72], cloth2: [46, 74, 50], boot: [60, 42, 32], accent: [220, 180, 90], mouthKind: "open", belt: [220, 180, 90] },
  joss: { name: "Joss Reed", skin: [196, 140, 108], skin2: [156, 100, 78], hair: [48, 36, 30], hairStyle: "cap", cloth: [110, 68, 48], cloth2: [72, 42, 32], boot: [36, 26, 22], accent: [180, 160, 130], mouthKind: "stern", prop: "dagger", belt: [40, 28, 24], bulk: 1 },
  aesther: { name: "Aesther", skin: [226, 196, 176], skin2: [186, 150, 136], hair: [200, 202, 210], hairStyle: "tied", cloth: [232, 238, 240], cloth2: [150, 164, 172], boot: [40, 44, 52], accent: [120, 150, 160], mouthKind: "stern", belt: [40, 48, 58] },
};

function urlFor(key, draw) {
  if (cache.has(key)) return cache.get(key);
  const grid = draw();
  const h = grid.length;
  const w = grid[0].length;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(w, h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = grid[y][x];
      const i = (y * w + x) * 4;
      if (!c) continue;
      image.data[i] = c[0];
      image.data[i + 1] = c[1];
      image.data[i + 2] = c[2];
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

function heartGrid() {
  const g = blank(32, 32);
  const red = [214, 46, 52];
  const deep = [138, 22, 34];
  const hi = [255, 176, 164];
  const shine = [255, 228, 220];
  for (let y = 0; y < 32; y += 1) {
    for (let x = 0; x < 32; x += 1) {
      const left = (x - 11) ** 2 + (y - 12) ** 2 <= 38;
      const right = (x - 20) ** 2 + (y - 12) ** 2 <= 38;
      const tri = y >= 12 && y <= 27 && Math.abs(x - 15.5) <= (27.4 - y) * 0.86;
      if (!(left || right || tri)) continue;
      const rim = y > 22 || (Math.abs(x - 15.5) > (26.2 - y) * 0.86 && y > 14);
      g[y][x] = rim ? deep : red;
    }
  }
  plot(g, 8, 9, shine);
  plot(g, 9, 9, shine);
  plot(g, 9, 10, hi);
  plot(g, 8, 10, hi);
  plot(g, 10, 10, hi);
  return g;
}

function plusGrid() {
  const g = blank(32, 32);
  const rim = [120, 72, 18];
  const mid = [240, 196, 72];
  const hi = [255, 236, 180];
  const shade = [176, 120, 32];
  const mark = [92, 52, 16];
  for (let y = 0; y < 32; y += 1) {
    for (let x = 0; x < 32; x += 1) {
      const dx = x - 15.5;
      const dy = y - 15.5;
      const d = Math.hypot(dx, dy);
      if (d <= 14.2) g[y][x] = dx > 3 || dy > 4 ? shade : mid;
      if (d <= 11.4) g[y][x] = mid;
      if (d <= 11.4 && dx < -2 && dy < -2) g[y][x] = hi;
      if (d > 12.2 && d <= 14.2) g[y][x] = rim;
    }
  }
  for (let i = 8; i <= 23; i += 1) {
    g[i][14] = mark;
    g[i][15] = mark;
    g[i][16] = mark;
    g[i][17] = mark;
    g[14][i] = mark;
    g[15][i] = mark;
    g[16][i] = mark;
    g[17][i] = mark;
  }
  return g;
}

function iconContinue() {
  const g = blank(32, 32);
  const stone = [132, 140, 154];
  const shade = [78, 86, 102];
  const gap = [14, 16, 24];
  const gold = [240, 196, 72];
  const gold2 = [176, 120, 32];
  rect(g, 5, 4, 22, 5, stone);
  rect(g, 5, 4, 6, 24, stone);
  rect(g, 7, 8, 3, 18, shade);
  rect(g, 21, 8, 6, 20, shade);
  rect(g, 11, 9, 10, 18, gap);
  rect(g, 14, 18, 4, 8, gold2);
  rect(g, 13, 15, 6, 4, gold);
  rect(g, 15, 12, 2, 4, gold);
  outline(g);
  return g;
}

function iconDungeon() {
  const g = blank(32, 32);
  const step = [108, 118, 134];
  const edge = [62, 70, 86];
  const wood = [110, 68, 36];
  rect(g, 3, 22, 18, 6, step);
  rect(g, 3, 22, 18, 2, edge);
  rect(g, 8, 14, 14, 6, step);
  rect(g, 8, 14, 14, 2, edge);
  rect(g, 13, 6, 10, 6, step);
  rect(g, 13, 6, 10, 2, edge);
  rect(g, 24, 16, 3, 10, wood);
  rect(g, 22, 7, 7, 8, [224, 108, 40]);
  rect(g, 24, 9, 3, 4, [255, 220, 120]);
  outline(g);
  return g;
}

function iconUpgrade() {
  const g = blank(32, 32);
  const iron = [186, 196, 208];
  const iron2 = [108, 118, 132];
  const wood = [122, 74, 40];
  rect(g, 5, 16, 22, 5, iron);
  rect(g, 5, 18, 4, 3, iron2);
  rect(g, 23, 18, 4, 3, iron2);
  rect(g, 11, 21, 10, 3, iron2);
  rect(g, 14, 24, 4, 4, wood);
  rect(g, 17, 4, 9, 4, iron);
  rect(g, 15, 5, 3, 3, iron2);
  rect(g, 13, 7, 3, 8, wood);
  outline(g);
  return g;
}

function iconSkills() {
  const g = blank(32, 32);
  const card = [46, 54, 98];
  const edge = [78, 90, 150];
  rect(g, 6, 4, 20, 24, card);
  rect(g, 8, 6, 16, 3, edge);
  oval(g, 12, 16, 4, 4, [240, 196, 72]);
  oval(g, 12, 16, 2, 2, [255, 230, 160]);
  oval(g, 20, 18, 4, 4, [214, 220, 230]);
  oval(g, 20, 18, 2, 2, [120, 128, 142]);
  outline(g);
  return g;
}

function iconItems() {
  const g = blank(32, 32);
  const bag = [96, 138, 78];
  const bag2 = [58, 90, 50];
  const gold = [240, 196, 72];
  rect(g, 7, 12, 18, 14, bag);
  rect(g, 9, 14, 14, 3, bag2);
  rect(g, 7, 7, 18, 6, bag2);
  rect(g, 14, 9, 4, 4, gold);
  rect(g, 10, 20, 12, 2, [36, 58, 34]);
  outline(g);
  return g;
}

function iconSpecialize() {
  const g = blank(32, 32);
  const slot = [54, 44, 72];
  const gold = [240, 196, 72];
  const blue = [130, 148, 255];
  rect(g, 4, 5, 11, 9, gold);
  rect(g, 6, 7, 7, 2, [255, 230, 160]);
  rect(g, 17, 5, 11, 9, blue);
  rect(g, 19, 7, 7, 2, [210, 218, 255]);
  rect(g, 4, 18, 11, 9, slot);
  rect(g, 17, 18, 11, 9, slot);
  rect(g, 6, 21, 7, 2, [80, 68, 100]);
  rect(g, 19, 21, 7, 2, [80, 68, 100]);
  outline(g);
  return g;
}

function iconHeroes() {
  const g = blank(32, 32);
  const skin = [232, 176, 138];
  const red = [176, 62, 50];
  const blue = [78, 98, 196];
  const ink = [36, 24, 22];
  rect(g, 3, 16, 12, 11, red);
  oval(g, 9, 12, 4, 5, skin);
  rect(g, 7, 11, 2, 2, ink);
  rect(g, 11, 11, 2, 2, ink);
  rect(g, 17, 16, 12, 11, blue);
  oval(g, 23, 13, 4, 5, skin);
  rect(g, 21, 12, 2, 2, ink);
  rect(g, 25, 12, 2, 2, ink);
  outline(g);
  return g;
}

const DOORS = {
  continue: iconContinue,
  dungeon: iconDungeon,
  upgrade: iconUpgrade,
  skills: iconSkills,
  items: iconItems,
  specialize: iconSpecialize,
  heroes: iconHeroes,
};

export function doorUrl(kind) {
  const draw = DOORS[kind] || iconDungeon;
  return urlFor(`door-${kind}`, draw);
}

export function coinUrl(kind) {
  return urlFor(`coin-${kind}`, () => coinGrid(kind));
}

function fistGrid() {
  const g = blank(32, 32);
  const skin = [232, 176, 138];
  const shade = [176, 112, 84];
  const hi = [255, 220, 196];
  const line = [112, 68, 52];
  rect(g, 9, 9, 15, 12, skin);
  rect(g, 11, 6, 11, 5, skin);
  rect(g, 12, 5, 9, 2, hi);
  rect(g, 14, 6, 1, 8, line);
  rect(g, 18, 6, 1, 8, line);
  rect(g, 6, 14, 18, 5, shade);
  rect(g, 7, 14, 15, 3, skin);
  rect(g, 21, 13, 4, 6, shade);
  rect(g, 12, 21, 8, 7, shade);
  rect(g, 13, 21, 6, 5, skin);
  plot(g, 12, 7, hi);
  plot(g, 16, 6, hi);
  return g;
}

function swordGrid() {
  const g = blank(32, 32);
  const steel = [226, 232, 240];
  const edge = [142, 154, 172];
  const gold = [240, 196, 72];
  const wood = [122, 74, 40];
  for (let i = 0; i <= 15; i += 1) {
    rect(g, 25 - i, 4 + i, 3, 3, steel);
    plot(g, 27 - i, 6 + i, edge);
  }
  rect(g, 27, 3, 2, 2, steel);
  for (let i = -4; i <= 4; i += 1) rect(g, 8 + i, 19 + i, 3, 3, gold);
  for (let i = 0; i <= 3; i += 1) rect(g, 6 - i, 23 + i, 3, 3, wood);
  rect(g, 1, 27, 3, 3, gold);
  outline(g);
  return g;
}

export function markUrl(kind) {
  const grid = kind === "heart" ? heartGrid() : kind === "fist" ? fistGrid() : kind === "sword" ? swordGrid() : plusGrid();
  return urlFor(`mark-${kind}`, () => grid);
}

function trimGrid(grid) {
  let x0 = grid[0].length;
  let y0 = grid.length;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[0].length; x += 1) {
      if (!grid[y][x]) continue;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return grid;
  x0 = Math.max(0, x0 - 1);
  y0 = Math.max(0, y0 - 1);
  x1 = Math.min(grid[0].length - 1, x1 + 1);
  y1 = Math.min(grid.length - 1, y1 + 1);
  return grid.slice(y0, y1 + 1).map((row) => row.slice(x0, x1 + 1));
}

export function portrait(id) {
  const creature = findFoe(id);
  const key = `cast-${id}`;
  let drawn = (creature?.art && creatureGrid(creature.art)) || heroGrid(id) || fighterGrid(id);
  if (creature && drawn) drawn = trimGrid(drawn);
  const alt = cache.has(key) || drawn;
  if (alt) {
    const src = urlFor(key, () => alt);
    const name = creature?.name || CAST[id]?.name || id;
    return `<img class="px" alt="${name}" src="${src}" draggable="false">`;
  }
  const spec = CAST[id] || CAST.warrior;
  const src = urlFor(`who-${spec.name}`, () => fighter(spec));
  return `<img class="px" alt="${spec.name}" src="${src}" draggable="false">`;
}
