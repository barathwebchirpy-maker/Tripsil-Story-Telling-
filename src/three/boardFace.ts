import { CanvasTexture, SRGBColorSpace } from "three";
import { BRAND, type Feature } from "@/journey/config";
import { BOARD_PX } from "@/components/boards/BoardCard";
import { PREVIEW_SRC } from "@/components/boards/boardContent";

/**
 * In-world board face: the feature card drawn into a texture on the display surface.
 *
 * The interactive card is DOM (drei <Html>) and is not depth-tested, so it cannot be shown while the
 * board is still rising out of the ground. The texture can: it is prepared before the board appears,
 * rises with the structure, is occluded by terrain, and sits exactly under the DOM card, which then
 * fades in on top once the board is up — no empty black screen, no pop-in.
 *
 * Layout mirrors components/boards/BoardCard.tsx (same 1000×600 px design, same typeface).
 */

const SCALE = 1.4; // texture px per CSS px (1400×840): crisp at board distance, ~6 MB GPU each, max ~2 alive

function family() {
  if (typeof document === "undefined") return "sans-serif";
  return getComputedStyle(document.body).fontFamily || "'Plus Jakarta Sans', sans-serif";
}

const previews = new Map<string, Promise<HTMLImageElement | undefined>>();
function previewFor(src: string) {
  const cached = previews.get(src);
  if (cached) return cached;
  const img = new Image();
  img.src = src;
  const ready = img.decode().then(() => img, () => { previews.delete(src); return undefined; });
  previews.set(src, ready);
  return ready;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

function draw(ctx: CanvasRenderingContext2D, feature: Feature, index: number, total: number, preview?: HTMLImageElement) {
  void index;
  void total;
  const f = family();
  const W = BOARD_PX.width;
  const H = BOARD_PX.height;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 18);
  ctx.fill();

  // Mirrors BoardCard's inactive surface: px-16, gap-12, 300 × 440 preview tile on the right.
  const left = 64;
  const tileX = W - 64 - 300;
  const tileY = (H - 440) / 2;
  const colW = tileX - 48 - left;
  const ls = ctx as CanvasRenderingContext2D & { letterSpacing: string };
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 52px ${f}`;
  ls.letterSpacing = "-1.5px";
  const title = wrap(ctx, feature.title, colW);
  const blockH = 24 + 24 + title.length * 55;
  let y = (H - blockH) / 2 + 19;
  ls.letterSpacing = "5px";
  ctx.font = `700 19px ${f}`;
  ctx.fillStyle = BRAND.blue;
  ctx.fillText(feature.eyebrow.toUpperCase(), left, y);
  ls.letterSpacing = "-1.5px";
  y += 24 + 46;
  ctx.font = `700 52px ${f}`;
  ctx.fillStyle = BRAND.navy;
  for (const l of title) {
    ctx.fillText(l, left - 2, y);
    y += 55;
  }
  ls.letterSpacing = "0px";

  // Preview tile: the same captured image the DOM card shows (PreviewTile, 300 × 440).
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(tileX, tileY, 300, 440, 26);
  ctx.fillStyle = "#FBF4F4";
  ctx.fill();
  ctx.clip();
  if (preview && preview.naturalWidth) ctx.drawImage(preview, tileX, tileY, 300, 440);
  ctx.restore();
}

/** Create the face texture; redraws once the web font (and app screenshot, if any) are ready. */
export function createBoardFace(feature: Feature, index: number, total: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(BOARD_PX.width * SCALE);
  canvas.height = Math.round(BOARD_PX.height * SCALE);
  const ctx = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  let disposed = false;
  texture.addEventListener("dispose", () => { disposed = true; });
  draw(ctx, feature, index, total);
  const f = family();
  Promise.all([previewFor(PREVIEW_SRC(feature.widget)), document.fonts.load(`700 52px ${f}`).catch(() => {})])
    .then(([image]) => {
      if (disposed) return;
      draw(ctx, feature, index, total, image);
      texture.needsUpdate = true;
    });
  return texture;
}
