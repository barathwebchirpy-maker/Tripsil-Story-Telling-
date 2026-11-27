// Captures the dev board gallery (/dev/boards) element by element with headless Chrome.
// usage: node tools/ui-crops/capture-previews.mjs <baseUrl> <outDir> [scale=2]
// Writes preview-<widget>.png (300×440 tiles) and board-<widget>.png (1000×600 completed compositions).
// Convert previews to public/tripsil-ui/previews/<widget>.webp with tools/ui-crops/previews_to_webp.py.
// The server must expose the gallery: `TRIPSIL_DEV_PAGES=1 npx next start -p 3100` (or `npm run dev`).
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base = "http://127.0.0.1:3100", outDir = "previews-out", scale = "2"] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const port = 9800 + Math.floor(Math.random() * 150);
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "pv-"))}`, "--no-first-run", "--hide-scrollbars", "about:blank"],
  { stdio: "ignore" },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
let id = 0;
const pending = new Map();
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;

try {
  let t;
  for (let i = 0; i < 50 && !t; i++) {
    try {
      t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page");
    } catch {}
    if (!t) await sleep(200);
  }
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    }
  };
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 2400, height: 1400, deviceScaleFactor: +scale, mobile: false });
  await send("Page.navigate", { url: `${base}/dev/boards` });
  await sleep(1500);
  // Wait for fonts and every image.
  await ev(`(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))); return true; })()`);
  await sleep(400);
  const ids = await ev(`[...document.querySelectorAll('[id^="preview-"],[id^="board-"]')].map((e) => e.id)`);
  for (const el of ids) {
    // Scroll the element into view and shoot it in the viewport (content below the fold is not painted).
    const r = await ev(`(() => { const e = document.getElementById(${JSON.stringify(el)}); e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; })()`);
    await sleep(350);
    const { data } = await send("Page.captureScreenshot", { format: "png", clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
    writeFileSync(join(outDir, `${el}.png`), Buffer.from(data, "base64"));
    console.log(el, Math.round(r.w), "x", Math.round(r.h));
  }
} catch (e) {
  console.error("ERR", e.message);
  process.exitCode = 1;
} finally {
  ws?.close();
  chrome.kill();
}
