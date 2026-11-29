// The original 32 × 19 activation, drawn on one transient surface. All stops share this pattern.
const cols = 32, rows = 19;
const tones = ["#ffffff", "#d6eaff", "#a9d6ff", "#8CCBFF", "#5aa2ff"];
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cells = Array.from({ length: rows * cols }, (_, i) => {
  const x = i % cols, y = Math.floor(i / cols);
  return { x: x * 500 / cols, y: y * 300 / rows, color: tones[Math.floor(random() * tones.length)],
    enter: Math.hypot(x - 15.5, y - 9) / Math.hypot(15.5, 9) * 0.22, exit: 0.22 + random() * 0.26 };
});
export const pixelDuration = 0.62;
export function drawPixels(ctx: CanvasRenderingContext2D, time: number) {
  ctx.clearRect(0, 0, 500, 300);
  for (const cell of cells) {
    const opacity = Math.min(1, (time - cell.enter) / 0.12, 1 - (time - cell.exit) / 0.14);
    if (opacity <= 0) continue;
    ctx.globalAlpha = opacity * 0.8;
    ctx.fillStyle = cell.color;
    ctx.beginPath();
    ctx.roundRect(cell.x + 0.5, cell.y + 0.5, 500 / cols - 1, 300 / rows - 1, 1);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
