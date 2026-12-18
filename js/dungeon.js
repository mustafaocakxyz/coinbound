/** Ten dungeon layers. Each one is a full run. Pixel rooms are hard pixels. */

export const FRAME = { w: 96, h: 52 };

export const LAYERS = [
  { id: 1, name: "Gatehall", brick: [92, 78, 64], deep: [28, 22, 20], floor: [54, 44, 36], fire: [255, 170, 64] },
  { id: 2, name: "Cellars", brick: [62, 78, 64], deep: [16, 28, 24], floor: [36, 48, 40], fire: [140, 210, 120] },
  { id: 3, name: "Ossuary", brick: [150, 140, 126], deep: [48, 42, 40], floor: [96, 88, 78], fire: [220, 210, 180] },
  { id: 4, name: "Cistern", brick: [48, 72, 86], deep: [12, 28, 40], floor: [28, 52, 62], fire: [120, 210, 220] },
  { id: 5, name: "Forge", brick: [86, 48, 40], deep: [36, 14, 12], floor: [48, 28, 22], fire: [255, 120, 40] },
  { id: 6, name: "Warren", brick: [78, 64, 42], deep: [28, 22, 12], floor: [46, 36, 22], fire: [210, 160, 70] },
  { id: 7, name: "Chapel", brick: [64, 58, 86], deep: [22, 16, 36], floor: [40, 36, 56], fire: [190, 160, 255] },
  { id: 8, name: "Vault", brick: [70, 74, 82], deep: [18, 20, 26], floor: [42, 44, 50], fire: [240, 200, 90] },
  { id: 9, name: "Abyss", brick: [32, 36, 58], deep: [8, 8, 18], floor: [18, 20, 36], fire: [90, 140, 255] },
  { id: 10, name: "Thronewell", brick: [48, 36, 28], deep: [16, 10, 8], floor: [36, 26, 16], fire: [255, 210, 90] },
];

export function layerById(id) {
  return LAYERS.find((layer) => layer.id === id) || LAYERS[0];
}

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

function mix(c, n) {
  return c.map((v) => Math.max(0, Math.min(255, v + n)));
}

function brickWall(g, y0, y1, color) {
  const mortar = mix(color, -28);
  const hi = mix(color, 22);
  for (let y = y0; y < y1; y += 1) {
    const row = Math.floor((y - y0) / 4);
    const shift = row % 2 ? 4 : 0;
    for (let x = 0; x < FRAME.w; x += 1) {
      const edge = (x + shift) % 8 === 0 || (y - y0) % 4 === 0;
      plot(g, x, y, edge ? mortar : x % 8 < 2 ? hi : color);
    }
  }
}

function arch(g, color) {
  const cx = 48;
  const top = 8;
  for (let y = top; y < 30; y += 1) {
    const t = (y - top) / 22;
    const half = y < 16 ? Math.round(8 + (y - top) * 1.6) : 18;
    for (let x = cx - half; x <= cx + half; x += 1) plot(g, x, y, color);
  }
}

function torch(g, x, y, fire) {
  rect(g, x, y + 4, 2, 12, [92, 64, 40]);
  rect(g, x - 1, y + 3, 4, 2, [70, 48, 32]);
  const hot = [255, 244, 210];
  plot(g, x, y + 2, fire);
  plot(g, x + 1, y + 1, fire);
  plot(g, x, y, hot);
  plot(g, x - 1, y + 2, mix(fire, -40));
  plot(g, x + 1, y + 3, mix(fire, -20));
}

function stairs(g, color) {
  const dark = mix(color, -30);
  const hi = mix(color, 18);
  for (let step = 0; step < 5; step += 1) {
    const y = 30 + step * 4;
    rect(g, 74 - step * 2, y, 18 + step * 2, 4, step % 2 ? dark : color);
    rect(g, 74 - step * 2, y, 18 + step * 2, 1, hi);
  }
}

function gate(g) {
  const iron = [150, 156, 164];
  const dark = [40, 42, 48];
  for (let x = 32; x <= 64; x += 4) rect(g, x, 10, 2, 20, x % 8 ? iron : dark);
  rect(g, 32, 12, 34, 2, iron);
  rect(g, 32, 24, 34, 2, dark);
}

function banner(g, fire) {
  rect(g, 44, 6, 8, 12, fire);
  rect(g, 44, 6, 8, 1, [255, 236, 190]);
  rect(g, 46, 9, 4, 2, [255, 236, 190]);
  plot(g, 47, 17, mix(fire, -40));
  plot(g, 48, 18, mix(fire, -40));
}

/** mode: open, here, cleared, sealed */
export function chamberGrid(layerId, mode) {
  const layer = layerById(layerId);
  const g = blank();
  const night = mix(layer.deep, -8);
  rect(g, 0, 0, FRAME.w, FRAME.h, night);
  brickWall(g, 0, 32, layer.brick);
  arch(g, layer.deep);
  brickWall(g, 32, FRAME.h, layer.floor);
  for (let x = 4; x < FRAME.w; x += 12) rect(g, x, 38, 1, 14, mix(layer.floor, -22));
  rect(g, 0, 30, FRAME.w, 2, mix(layer.brick, -18));
  if (mode !== "sealed") torch(g, 12, 12, layer.fire);
  if (layer.id >= 5 && mode !== "sealed") torch(g, 78, 14, layer.fire);
  if (layer.id === 10) {
    rect(g, 40, 16, 16, 8, mix(layer.fire, -80));
    rect(g, 42, 14, 4, 6, layer.fire);
    rect(g, 50, 14, 4, 6, layer.fire);
  }
  if (layer.id < 10) stairs(g, layer.floor);
  if (mode === "sealed") gate(g);
  if (mode === "cleared") banner(g, layer.fire);
  if (mode === "here") {
    rect(g, 46, 22, 4, 6, [240, 200, 80]);
    plot(g, 47, 23, [255, 236, 180]);
  }
  return g;
}
