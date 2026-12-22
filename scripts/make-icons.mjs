// Draws the app icon (purple square with piano keys) as PNG, no dependencies.
import fs from 'node:fs';
import zlib from 'node:zlib';

function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x / size, y / size);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const COLORS = [[255, 77, 77], [255, 159, 28], [255, 214, 10], [60, 200, 90], [37, 185, 232]];
function pixel(x, y) {
  const bg = [108, 60, 224, 255];
  // keyboard area (inside the maskable safe zone)
  const L = 0.2, R = 0.8, T = 0.28, B = 0.74;
  if (x < L || x > R || y < T || y > B) return bg;
  const kx = (x - L) / (R - L), ky = (y - T) / (B - T);
  const n = 5, w = 1 / n, i = Math.floor(kx / w), within = kx / w - i;
  // black keys between white keys 0-1, 1-2, 3-4
  const blackAt = [1, 2, 4];
  for (const b of blackAt) {
    if (Math.abs(kx - b * w) < w * 0.28 && ky < 0.6) return [30, 24, 45, 255];
  }
  if (within < 0.06 || within > 0.94) return [80, 60, 140, 255];
  if (ky > 0.8) return [...COLORS[Math.min(i, 4)], 255];
  return [255, 255, 255, 255];
}

fs.mkdirSync('public/icons', { recursive: true });
for (const s of [192, 512]) fs.writeFileSync(`public/icons/icon-${s}.png`, png(s, pixel));
console.log('icons written');
