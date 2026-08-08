// One-off generator for placeholder PWA icons: a fox-face glyph on a parchment
// disc, matching the app's "Sprout" companion theme. Hand-encodes a minimal
// PNG (no image library) so this has zero dependencies. Replace with a real
// branded icon whenever convenient.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const BG = [234, 124, 60]; // #ea7c3c, matches --color-primary in globals.css
const FG = [255, 246, 234]; // cream muzzle/ear color

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c;
    }
    return t;
  })());
  c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

// Stylized fox face: two round ear bumps + a cream muzzle patch + a small
// dark nose, in normalized coordinates (nx, ny in [-1, 1], origin at center).
function inEarBump(nx, ny, side) {
  const dx = nx - side * 0.5;
  const dy = ny + 0.62;
  return dx * dx + dy * dy <= 0.16 * 0.16;
}

function inMuzzle(nx, ny) {
  return (nx * nx) / (0.42 * 0.42) + ((ny - 0.22) * (ny - 0.22)) / (0.36 * 0.36) <= 1;
}

function inNose(nx, ny) {
  return (nx * nx) / (0.08 * 0.08) + ((ny - 0.04) * (ny - 0.04)) / (0.06 * 0.06) <= 1;
}

function foxColor(nx, ny) {
  if (inMuzzle(nx, ny) && inNose(nx, ny - 0.06)) return [74, 56, 38]; // ink nose (inside the muzzle)
  if (inMuzzle(nx, ny)) return FG;
  if (inEarBump(nx, ny, -1) || inEarBump(nx, ny, 1)) return FG;
  return BG;
}

function makeIcon(size) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.46;
  const rowBytes = size * 3;
  const raw = Buffer.alloc((rowBytes + 1) * size);

  for (let y = 0; y < size; y++) {
    const rowStart = y * (rowBytes + 1);
    raw[rowStart] = 0; // filter type: none
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const inDisc = dx * dx + dy * dy <= r * r;

      let color = [255, 255, 255];
      if (inDisc) {
        const nx = dx / r;
        const ny = dy / r;
        color = foxColor(nx, ny);
      }

      const px = rowStart + 1 + x * 3;
      raw[px] = color[0];
      raw[px + 1] = color[1];
      raw[px + 2] = color[2];
    }
  }

  const idat = deflateSync(raw);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

writeFileSync(new URL("../public/icons/icon-192.png", import.meta.url), makeIcon(192));
writeFileSync(new URL("../public/icons/icon-512.png", import.meta.url), makeIcon(512));
console.log("Wrote public/icons/icon-192.png and icon-512.png");
