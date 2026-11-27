/**
 * Capture the matching hero preview stills from the LIVE scene (M01).
 *
 * usage: node tools/capture-hero-preview.mjs [baseUrl=http://localhost:3000] [chromePath]
 * Writes public/hero/preview-landscape.webp (1920×1080) and preview-portrait.webp (phone profile).
 * Re-run whenever the car, lighting or hero camera changes, so the still always matches frame 1.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.argv[2] ?? "http://localhost:3000";
const CHROME = process.argv[3] ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function capture({ query, width, height, dpr, mobile, out }) {
  const port = 9300 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "hero-"))}`, `--window-size=${width},${height}`, "--ignore-gpu-blocklist", "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  let ws;
  try {
    let t;
    for (let i = 0; i < 50 && !t; i++) {
      try { t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page"); } catch {}
      if (!t) await sleep(200);
    }
    ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } };
    const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true }))?.result?.value;
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile });
    await send("Page.navigate", { url: `${base}/?capture=hero&debug&${query}` });
    for (let i = 0; i < 600; i++) {
      const s = await ev(`window.__journey ? JSON.stringify({ r: window.__journey.getSnapshot().ready, l: window.__journey.getSnapshot().live }) : null`);
      if (s && JSON.parse(s).r && JSON.parse(s).l) break;
      await sleep(100);
    }
    await sleep(3500); // textures settle
    const { data } = await send("Page.captureScreenshot", { format: "webp", quality: 82 });
    writeFileSync(out, Buffer.from(data, "base64"));
    console.log("wrote", out);
  } finally {
    ws?.close();
    chrome.kill();
  }
}

mkdirSync("public/hero", { recursive: true });
await capture({ query: "quality=high&device=desktop", width: 1920, height: 1080, dpr: 1, mobile: false, out: "public/hero/preview-landscape.webp" });
await capture({ query: "device=mobile", width: 430, height: 932, dpr: 2, mobile: true, out: "public/hero/preview-portrait.webp" });
