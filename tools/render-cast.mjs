import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { STYLES, CLASSES, FRAME } from "../js/cast-alts.js";

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    const row = y * (w * 4 + 1);
    raw[row] = 0;
    rgba.copy(raw, row + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const scale = 4;
const pad = 18;
const label = 10;
const cellW = FRAME.w * scale;
const cellH = FRAME.h * scale;
const cols = STYLES.length;
const rows = CLASSES.length;
const W = pad + cols * (cellW + pad);
const H = pad + label + rows * (cellH + pad + label);
const img = Buffer.alloc(W * H * 4);
const bg = [14, 16, 22, 255];
for (let i = 0; i < W * H; i += 1) {
  img[i * 4] = bg[0];
  img[i * 4 + 1] = bg[1];
  img[i * 4 + 2] = bg[2];
  img[i * 4 + 3] = 255;
}

function put(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H || !c) return;
  const i = (y * W + x) * 4;
  img[i] = c[0];
  img[i + 1] = c[1];
  img[i + 2] = c[2];
  img[i + 3] = 255;
}

STYLES.forEach((style, col) => {
  CLASSES.forEach((role, row) => {
    const grid = style.draw[role.id]();
    const ox = pad + col * (cellW + pad);
    const oy = pad + label + row * (cellH + pad + label);
    for (let y = 0; y < FRAME.h; y += 1) {
      for (let x = 0; x < FRAME.w; x += 1) {
        const c = grid[y][x];
        if (!c) continue;
        for (let sy = 0; sy < scale; sy += 1) {
          for (let sx = 0; sx < scale; sx += 1) put(ox + x * scale + sx, oy + y * scale + sy, c);
        }
      }
    }
  });
});

const out = "/Users/mustafaocak/Heads or Tails - Real Try/preview/cast-sheet.png";
writeFileSync(out, png(W, H, img));
console.log(out, W, H);
