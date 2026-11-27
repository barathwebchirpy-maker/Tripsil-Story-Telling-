import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { mulberry32 } from "./path";
import { noise2 } from "./noise";

/**
 * Procedural textures generated on canvas at load (no image files).
 * Stand-ins for photographic PBR sets — swap via ASSETS (src/assets.ts).
 */

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return { c, ctx: c.getContext("2d")! };
}

function finish(t: Texture, color: boolean, repeat = true) {
  if (color) t.colorSpace = SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Tileable fractal noise height field in [0,1]. */
function heightField(size: number, scales: [number, number][], seed: number) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      let norm = 0;
      for (const [period, amp] of scales) {
        // Periodic sampling so the texture tiles seamlessly.
        const fx = (x / size) * period;
        const fy = (y / size) * period;
        const a = noise2(fx + seed, fy - seed);
        const b = noise2(fx - period + seed, fy - seed);
        const c = noise2(fx + seed, fy - period - seed);
        const d = noise2(fx - period + seed, fy - period - seed);
        const tx = x / size;
        const ty = y / size;
        v += amp * ((a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty);
        norm += amp;
      }
      h[y * size + x] = v / norm;
    }
  }
  return h;
}

/** Tangent-space normal map from a height field (Sobel). */
function normalMap(h: Float32Array, size: number, strength: number) {
  const { c, ctx } = canvas(size);
  const img = ctx.createImageData(size, size);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / len) * 0.5 * 255 + 127;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finish(new CanvasTexture(c), false);
}

function greyMap(h: Float32Array, size: number, lo: number, hi: number, color: boolean) {
  const { c, ctx } = canvas(size);
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = lo + (hi - lo) * h[i];
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return finish(new CanvasTexture(c), color);
}

/* ---------- Asphalt: aggregate grain, wear, patching; colour + roughness + normal ---------- */

export function asphaltSet() {
  const size = 512;
  const h = heightField(size, [[96, 1], [192, 0.7], [24, 0.12]], 3.7);
  const rnd = mulberry32(42);
  // Add sharp aggregate stones into the height field.
  for (let i = 0; i < 14000; i++) {
    const x = Math.floor(rnd() * size);
    const y = Math.floor(rnd() * size);
    h[y * size + x] += 0.18 + rnd() * 0.12; // single-pixel aggregate (~1.5 cm)
  }
  for (let i = 0; i < h.length; i++) h[i] = Math.min(1, h[i] * 0.85);

  const color = greyMap(h, size, 178, 232, true);
  // Tyre-polished lanes: darker, smoother bands in each wheel track.
  const cctx = (color.image as HTMLCanvasElement).getContext("2d")!;
  const rough = greyMap(h, size, 200, 255, false);
  const rctx = (rough.image as HTMLCanvasElement).getContext("2d")!;
  for (const lane of [0.18, 0.31, 0.69, 0.82]) {
    cctx.fillStyle = "rgba(40,40,40,0.12)";
    cctx.fillRect(lane * size - 16, 0, 32, size);
    rctx.fillStyle = "rgba(80,80,80,0.35)";
    rctx.fillRect(lane * size - 16, 0, 32, size);
  }
  // Sealed cracks.
  cctx.strokeStyle = "rgba(25,25,25,0.35)";
  cctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    let x = rnd() * size;
    let y = rnd() * size;
    cctx.beginPath();
    cctx.moveTo(x, y);
    for (let k = 0; k < 14; k++) {
      x += (rnd() - 0.5) * 22;
      y += rnd() * 18;
      cctx.lineTo(x, y);
    }
    cctx.stroke();
  }
  color.needsUpdate = rough.needsUpdate = true;
  return { map: color, roughnessMap: rough, normalMap: normalMap(h, size, 1.6) };
}

/* ---------- Ground detail: soil + grass mottling, tiled across the terrain ---------- */

export function groundSet() {
  const size = 512;
  const h = heightField(size, [[8, 1], [32, 0.7], [96, 0.5]], 9.1);
  const map = greyMap(h, size, 165, 255, true);
  const ctx = (map.image as HTMLCanvasElement).getContext("2d")!;
  const rnd = mulberry32(7);
  // Fine grass strokes for close-range texture.
  for (let i = 0; i < 14000; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const v = 140 + rnd() * 100;
    ctx.strokeStyle = `rgba(${v},${v},${v},0.5)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.5) * 3, y - 2 - rnd() * 4);
    ctx.stroke();
  }
  map.needsUpdate = true;
  return { map, normalMap: normalMap(h, size, 3) };
}

/* ---------- Foliage cards (alpha) ---------- */

type FoliageKind = "leaves" | "needles" | "grass";

export function foliageTexture(kind: FoliageKind) {
  const size = 256;
  const { c, ctx } = canvas(size);
  const rnd = mulberry32(kind === "leaves" ? 11 : kind === "needles" ? 23 : 37);
  const shade = (base: number, spread: number) => {
    const v = base + rnd() * spread;
    // Neutral-green leaf tones; material colour tints them per environment.
    return `rgb(${Math.round(v * 0.86)},${Math.round(v)},${Math.round(v * 0.62)})`;
  };

  if (kind === "leaves") {
    // A rounded spray of individual leaves, denser at the centre.
    for (let i = 0; i < 520; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 112;
      const x = 128 + Math.cos(a) * r;
      const y = 128 + Math.sin(a) * r;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rnd() * Math.PI * 2);
      ctx.fillStyle = shade(120 - r * 0.35, 90);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3 + rnd() * 4, 7 + rnd() * 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (kind === "needles") {
    // A drooping conifer branch: central twig with needle strokes.
    for (let b = 0; b < 7; b++) {
      const x0 = 30 + b * 30;
      ctx.strokeStyle = "rgb(70,58,44)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, 10);
      ctx.quadraticCurveTo(x0 + 8, 130, x0 - 4, 250);
      ctx.stroke();
      for (let i = 0; i < 90; i++) {
        const t = rnd();
        const x = x0 + Math.sin(t * 3) * 6;
        const y = 10 + t * 240;
        const len = 10 + rnd() * 16;
        const ang = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7) + Math.PI / 2;
        ctx.strokeStyle = shade(70, 70);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
    }
  } else {
    // Grass clump: tapered blades rising from the bottom edge.
    for (let i = 0; i < 140; i++) {
      const x = 20 + rnd() * 216;
      const hgt = 120 + rnd() * 130;
      const lean = (rnd() - 0.5) * 60;
      ctx.fillStyle = shade(95, 90);
      ctx.beginPath();
      ctx.moveTo(x - 2.5, 256);
      ctx.quadraticCurveTo(x + lean * 0.4, 256 - hgt * 0.6, x + lean, 256 - hgt);
      ctx.quadraticCurveTo(x + lean * 0.4 + 1, 256 - hgt * 0.6, x + 2.5, 256);
      ctx.fill();
    }
  }
  return dilatedTexture(ctx, size);
}

/**
 * Canvas stores fully transparent pixels as black, which bleeds into leaf edges
 * when mipmapped (dark speckled fringes). Copy into a DataTexture and fill
 * transparent texels with the average foliage colour instead.
 */
function dilatedTexture(ctx: CanvasRenderingContext2D, size: number) {
  const src = ctx.getImageData(0, 0, size, size).data;
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < src.length; i += 4) {
    if (src[i + 3] > 128) {
      r += src[i];
      g += src[i + 1];
      b += src[i + 2];
      n++;
    }
  }
  const avg = n ? [r / n, g / n, b / n] : [90, 110, 70];
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = (y * size + x) * 4;
      const d = ((size - 1 - y) * size + x) * 4; // flip so v=0 is the bottom of the drawing
      const a = src[s + 3];
      const t = a / 255;
      data[d] = src[s] * t + avg[0] * (1 - t);
      data[d + 1] = src[s + 1] * t + avg[1] * (1 - t);
      data[d + 2] = src[s + 2] * t + avg[2] * (1 - t);
      data[d + 3] = a;
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat);
  tex.colorSpace = SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/* ---------- Signage ---------- */

export function signTexture(text: string, sub: string) {
  const { c, ctx } = canvas(512);
  c.height = 128;
  ctx.fillStyle = "#1c1e22";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#f3eee6";
  ctx.font = "600 64px 'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 56);
  ctx.font = "500 20px 'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif";
  ctx.fillStyle = "rgba(243,238,230,0.6)";
  ctx.fillText(sub, 256, 104);
  return finish(new CanvasTexture(c), true, false);
}
