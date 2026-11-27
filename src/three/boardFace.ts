import { CanvasTexture, SRGBColorSpace } from "three";
import { ASSETS } from "@/assets";
import { BRAND, type Feature } from "@/journey/config";
import { BOARD_PX } from "@/components/boards/BoardCard";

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

function draw(ctx: CanvasRenderingContext2D, feature: Feature, index: number, total: number, screen?: HTMLImageElement) {
  const f = family();
  const W = BOARD_PX.width;
  const H = BOARD_PX.height;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 18);
  ctx.fill();

  const left = 64;
  const colW = W - left - 40 - 56 - 258;
  // Eyebrow: "01 / 07 ── PLAN TOGETHER"
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 17px ${f}`;
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "4px";
  ctx.fillStyle = "rgba(27,51,94,0.35)";
  const idx = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  ctx.fillText(idx, left, 78);
  const idxW = ctx.measureText(idx).width;
  ctx.fillStyle = "rgba(27,51,94,0.15)";
  ctx.fillRect(left + idxW + 16, 72, 32, 1.5);
  ctx.fillStyle = BRAND.blue;
  ctx.fillText(feature.eyebrow.toUpperCase(), left + idxW + 64, 78);
  (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";

  // Title (bottom-aligned block like the card's mt-auto), body, action pill.
  ctx.font = `600 64px ${f}`;
  const title = wrap(ctx, feature.title, colW);
  ctx.font = `400 27px ${f}`;
  const body = wrap(ctx, feature.body, Math.min(colW, 22 * 15));
  const blockH = title.length * 65 + 24 + body.length * 38;
  let y = H / 2 + 30 - blockH / 2 + 52;
  ctx.fillStyle = BRAND.navy;
  ctx.font = `600 64px ${f}`;
  for (const l of title) {
    ctx.fillText(l, left - 2, y);
    y += 65;
  }
  y += 18;
  ctx.fillStyle = "rgba(27,51,94,0.6)";
  ctx.font = `400 27px ${f}`;
  for (const l of body) {
    ctx.fillText(l, left, y);
    y += 38;
  }
  ctx.fillStyle = "#f1f4f9";
  ctx.beginPath();
  ctx.roundRect(left, H - 50 - 64, 198, 64, 32);
  ctx.fill();
  ctx.fillStyle = BRAND.navy;
  ctx.font = `600 20px ${f}`;
  ctx.fillText("Take a look  →", left + 32, H - 50 - 25);

  // Phone preview (real screenshot when supplied; neutral skeleton otherwise — never invented UI).
  const px = W - 40 - 258;
  const py = (H - 520) / 2;
  ctx.fillStyle = "#0e1726";
  ctx.beginPath();
  ctx.roundRect(px, py, 258, 520, 44);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px + 7, py + 7, 244, 506, 37);
  ctx.clip();
  ctx.fillStyle = "#f4f6f9";
  ctx.fillRect(px + 7, py + 7, 244, 506);
  if (screen) {
    ctx.drawImage(screen, px + 7, py + 7, 244, 506);
  } else {
    const block = "rgba(27,51,94,0.07)";
    ctx.fillStyle = block;
    ctx.beginPath();
    ctx.roundRect(px + 23, py + 63, 140, 20, 10);
    ctx.roundRect(px + 23, py + 95, 212, 96, 12);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const ry = py + 207 + i * 52;
      ctx.fillStyle = "rgba(2,115,252,0.15)";
      ctx.beginPath();
      ctx.arc(px + 41, ry + 18, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = block;
      ctx.beginPath();
      ctx.roundRect(px + 71, ry + 8, 140, 10, 5);
      ctx.roundRect(px + 71, ry + 26, 88, 10, 5);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle = "#0e1726";
  ctx.beginPath();
  ctx.roundRect(px + 92, py + 9, 74, 22, 11);
  ctx.fill();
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
  let screen: HTMLImageElement | undefined;
  const redraw = () => {
    draw(ctx, feature, index, total, screen);
    texture.needsUpdate = true;
  };
  redraw();
  const f = family();
  Promise.all([document.fonts.load(`600 64px ${f}`), document.fonts.load(`400 27px ${f}`), document.fonts.load(`600 17px ${f}`)])
    .then(redraw)
    .catch(() => {});
  const src = ASSETS.appScreens[feature.widget];
  if (src) {
    const img = new Image();
    img.onload = () => {
      screen = img;
      redraw();
    };
    img.src = src;
  }
  return texture;
}
