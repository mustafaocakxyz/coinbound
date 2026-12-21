/** Fight backdrops: one pixel room per act, drawn once and cached as an image. */

const W = 120;
const H = 96;

const ACTS = {
  1: { name: "Gatehall", sky: [22, 16, 18], wall: [88, 70, 58], mortar: [52, 40, 34], floor: [62, 48, 38], glow: [255, 160, 70], accent: [150, 60, 50] },
  2: { name: "Catacombs", sky: [10, 18, 16], wall: [58, 74, 64], mortar: [30, 42, 36], floor: [40, 52, 44], glow: [140, 230, 130], accent: [214, 206, 180] },
  3: { name: "The Abyss", sky: [8, 8, 22], wall: [40, 42, 78], mortar: [20, 22, 46], floor: [26, 28, 56], glow: [120, 150, 255], accent: [170, 120, 255] },
  4: { name: "Thronewell", sky: [20, 12, 6], wall: [92, 70, 40], mortar: [56, 40, 22], floor: [70, 52, 28], glow: [255, 210, 90], accent: [240, 190, 70] },
};

export function actName(act) {
  return (ACTS[act] || ACTS[1]).name;
}

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function hash(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

const cache = new Map();

export function backdropUrl(act) {
  const key = `bd-${act}`;
  if (cache.has(key)) return cache.get(key);
  const P = ACTS[act] || ACTS[1];
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(W, H);
  const put = (x, y, c) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    img.data.set([c[0], c[1], c[2], 255], (y * W + x) * 4);
  };
  const horizon = 62;
  const torches = [[18, 30], [W - 19, 30]];
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      let c;
      if (y < horizon) {
        // wall of bricks, with a dark arch in the middle
        const row = Math.floor(y / 5);
        const shift = row % 2 ? 5 : 0;
        const mortar = y % 5 === 0 || (x + shift) % 10 === 0;
        const n = hash(Math.floor((x + shift) / 10), row);
        c = mortar ? P.mortar : mix(P.wall, P.mortar, n * 0.35);
        if (!mortar && (x + shift) % 10 === 1) c = mix(c, [255, 255, 255], 0.06);
        const ax = x - W / 2;
        const archTop = 18;
        const inArch = y > archTop && Math.abs(ax) < 22 && (y > 34 || ax * ax + ((y - 36) * 1.2) ** 2 < 22 * 22);
        if (inArch) {
          const depth = 1 - (y - archTop) / (horizon - archTop);
          c = mix(P.sky, mix(P.sky, P.glow, 0.25), Math.max(0, 0.25 - depth * 0.25));
          if (act === 3 && hash(x, y) > 0.985) c = [200, 200, 255];
        }
        // pillars
        if (Math.abs(ax) >= 22 && Math.abs(ax) < 26) c = mix(P.wall, [255, 255, 255], Math.abs(ax) < 23 ? 0.12 : 0);
        if (Math.abs(ax) >= 26 && Math.abs(ax) < 27) c = P.mortar;
      } else {
        // floor tiles with perspective lines
        const depth = (y - horizon) / (H - horizon);
        const cx = (x - W / 2) / (0.4 + depth);
        const tileX = Math.floor(cx / 14);
        const tileY = Math.floor(Math.log(1 + depth * 6) * 6);
        const seam = Math.abs(cx % 14) < 0.9 || Math.abs((Math.log(1 + depth * 6) * 6) % 1) < 0.08;
        c = mix(P.floor, P.mortar, seam ? 0.7 : hash(tileX, tileY) * 0.25);
        c = mix(c, [0, 0, 0], 0.15 - depth * 0.15);
      }
      // torchlight
      for (const [tx, ty] of torches) {
        const d = Math.hypot(x - tx, (y - ty) * 1.2);
        if (d < 34) c = mix(c, P.glow, (1 - d / 34) ** 2 * 0.45);
      }
      // vignette
      const vx = (x - W / 2) / (W / 2);
      const vy = (y - H * 0.45) / (H * 0.6);
      c = mix(c, [0, 0, 0], Math.min(0.75, (vx * vx + vy * vy) * 0.38));
      put(x, y, c);
    }
  }
  // torches
  for (const [tx, ty] of torches) {
    for (let i = 0; i < 9; i += 1) put(tx, ty + 3 + i, [70, 46, 30]);
    put(tx - 1, ty + 3, [90, 60, 40]);
    put(tx + 1, ty + 3, [90, 60, 40]);
    put(tx, ty, [255, 250, 220]);
    put(tx, ty + 1, P.glow);
    put(tx - 1, ty + 1, mix(P.glow, [0, 0, 0], 0.3));
    put(tx + 1, ty + 2, mix(P.glow, [0, 0, 0], 0.2));
    put(tx, ty + 2, P.glow);
  }
  // act details
  if (act === 2) {
    for (const [x, y] of [[30, 60], [88, 59], [44, 61], [76, 61]]) {
      for (let i = 0; i < 4; i += 1) put(x + i, y, P.accent);
      put(x, y - 1, P.accent);
      put(x + 1, y - 2, P.accent);
      put(x + 2, y - 1, P.accent);
    }
  }
  if (act === 3) {
    for (const [x, y, h] of [[8, 61, 10], [112, 61, 12], [34, 62, 6], [90, 62, 7]]) {
      for (let i = 0; i < h; i += 1) {
        const hw = Math.max(0, Math.round((h - i) / 3));
        for (let k = -hw; k <= hw; k += 1) put(x + k, y - i, k < 0 ? [190, 160, 255] : P.accent);
      }
    }
  }
  if (act === 4) {
    for (let x = 48; x < 72; x += 1) for (let y = 40; y < 62; y += 1) if (y > 44 || (x % 6 < 3)) put(x, y, mix(P.accent, [60, 40, 10], (y - 40) / 30));
  }
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}
