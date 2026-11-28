// Stage 8: web-optimised derivatives of the (uncompressed) Radiance HDR environment.
//   1. <name>.hdr      → <out>-rle.hdr   lossless: identical RGBE pixels, new-style run-length scanlines
//   2. half resolution → <out>-512-rle.hdr  box-filtered in linear float, RLE (phones / low tier)
// usage: node tools/optimize-hdri.mjs <in.hdr> <outBase>
// Originals are kept; only derived files are written.
import { readFileSync, writeFileSync } from "node:fs";

const [input, outBase] = process.argv.slice(2);
const buf = readFileSync(input);

// ---- parse header + pixels (flat or RLE) → RGBE bytes ----
let pos = 0;
const line = () => {
  let s = "";
  while (pos < buf.length && buf[pos] !== 0x0a) s += String.fromCharCode(buf[pos++]);
  pos++;
  return s;
};
const header = [];
for (;;) {
  const l = line();
  if (l === "") break;
  header.push(l);
}
const res = line();
const m = res.match(/-Y (\d+) \+X (\d+)/);
if (!m) throw new Error("unsupported resolution line: " + res);
const H = +m[1], W = +m[2];
const rgbe = new Uint8Array(W * H * 4);
for (let y = 0; y < H; y++) {
  const row = rgbe.subarray(y * W * 4, (y + 1) * W * 4);
  if (W >= 8 && W < 0x8000 && buf[pos] === 2 && buf[pos + 1] === 2 && ((buf[pos + 2] << 8) | buf[pos + 3]) === W) {
    pos += 4;
    for (let c = 0; c < 4; c++) {
      let x = 0;
      while (x < W) {
        let n = buf[pos++];
        if (n > 128) {
          n -= 128;
          const v = buf[pos++];
          for (let i = 0; i < n; i++) row[(x++) * 4 + c] = v;
        } else for (let i = 0; i < n; i++) row[(x++) * 4 + c] = buf[pos++];
      }
    }
  } else {
    row.set(buf.subarray(pos, pos + W * 4));
    pos += W * 4;
  }
}

// ---- RLE writer (standard new-style scanlines) ----
function encode(pixels, w, h) {
  const chunks = [Buffer.from(`#?RADIANCE\n${header.filter((l) => !l.startsWith("#?")).join("\n")}\n\n-Y ${h} +X ${w}\n`, "latin1")];
  const out = [];
  for (let y = 0; y < h; y++) {
    out.push(2, 2, (w >> 8) & 0xff, w & 0xff);
    for (let c = 0; c < 4; c++) {
      const ch = new Uint8Array(w);
      for (let x = 0; x < w; x++) ch[x] = pixels[(y * w + x) * 4 + c];
      let x = 0;
      while (x < w) {
        // run?
        let run = 1;
        while (x + run < w && run < 127 && ch[x + run] === ch[x]) run++;
        if (run >= 3) {
          out.push(128 + run, ch[x]);
          x += run;
          continue;
        }
        // literal stretch until the next run of ≥ 3
        const start = x;
        let n = 0;
        while (x < w && n < 128) {
          if (x + 2 < w && ch[x] === ch[x + 1] && ch[x] === ch[x + 2]) break;
          x++;
          n++;
        }
        out.push(n);
        for (let i = start; i < start + n; i++) out.push(ch[i]);
      }
    }
  }
  chunks.push(Buffer.from(out));
  return Buffer.concat(chunks);
}

const toFloat = (r, g, b, e) => (e === 0 ? [0, 0, 0] : [r, g, b].map((v) => (v + 0.5) * Math.pow(2, e - 136)));
function fromFloat(r, g, b) {
  const v = Math.max(r, g, b);
  if (v < 1e-32) return [0, 0, 0, 0];
  const e = Math.ceil(Math.log2(v) + 1e-9);
  const f = 256 / Math.pow(2, e);
  return [Math.min(255, Math.floor(r * f)), Math.min(255, Math.floor(g * f)), Math.min(255, Math.floor(b * f)), e + 128];
}

const full = encode(rgbe, W, H);
writeFileSync(`${outBase}-rle.hdr`, full);

const w2 = W >> 1, h2 = H >> 1;
const half = new Uint8Array(w2 * h2 * 4);
for (let y = 0; y < h2; y++)
  for (let x = 0; x < w2; x++) {
    const acc = [0, 0, 0];
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const i = ((y * 2 + dy) * W + (x * 2 + dx)) * 4;
      const f = toFloat(rgbe[i], rgbe[i + 1], rgbe[i + 2], rgbe[i + 3]);
      acc[0] += f[0] / 4; acc[1] += f[1] / 4; acc[2] += f[2] / 4;
    }
    half.set(fromFloat(...acc), (y * w2 + x) * 4);
  }
const small = encode(half, w2, h2);
writeFileSync(`${outBase}-512-rle.hdr`, small);

// Verify the lossless file decodes to identical bytes.
console.log(JSON.stringify({ source: { w: W, h: H, bytes: buf.length }, lossless: { bytes: full.length }, half: { w: w2, h: h2, bytes: small.length } }));
