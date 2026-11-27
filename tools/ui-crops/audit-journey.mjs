// Stage 4/5 audit: drives the real production build through all seven boards with wheel, reverse,
// inertia burst, keyboard, touch and early-gesture cases; logs every animation frame in-page.
// usage: node audit45.mjs <url> <outDir>
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [url, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const W = 1600, H = 900;
const port = 9500 + Math.floor(Math.random() * 300);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "au-"))}`, `--window-size=${W},${H}`, "--ignore-gpu-blocklist", "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const logs = []; const events = [];
const send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async (e) => { try { const r = await Promise.race([send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }), sleep(5000).then(() => null)]); return r?.result?.value; } catch { return undefined; } };
const now = () => ev(`performance.now()`);
const mark = async (name, extra = {}) => { const t = await now(); events.push({ name, t, ...extra }); console.log(name, JSON.stringify(extra)); };
const snap = () => ev(`JSON.stringify((() => { const s = window.__journey.getSnapshot(); return { f: s.feature, ph: s.featurePhase, p: window.__journey.progress, mode: window.__journey.mode }; })())`).then((x) => (x ? JSON.parse(x) : null));
const until = async (expr, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(expr)) return Date.now() - t; await sleep(40); } return -1; };
const wheel = async (dy, n = 4, gap = 45) => { for (let i = 0; i < n; i++) { await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: W / 2, y: H * 0.6, deltaX: 0, deltaY: dy }); await sleep(gap); } };
const shot = async (name) => { const r = await Promise.race([send("Page.captureScreenshot", { format: "jpeg", quality: 82 }), sleep(8000).then(() => null)]); if (r) writeFileSync(`${outDir}/${name}.jpg`, Buffer.from(r.data, "base64")); };
const holdIs = (f) => `(() => { const s = window.__journey.getSnapshot(); return s.feature === "${f}" && s.featurePhase === "hold"; })()`;

const LOGGER = `(() => {
  window.__log = [];
  const cv = document.querySelector("canvas");
  let last = performance.now();
  const loop = (t) => {
    const j = window.__journey, s = j.getSnapshot(), v = window.__vehicle;
    const cards = [...document.querySelectorAll("article.board-card")];
    let content = 0, blue = 0;
    for (const c of cards) { const k = c.children; if (k[2]) content = Math.max(content, +getComputedStyle(k[2]).opacity); if (k[1]) blue = Math.max(blue, +getComputedStyle(k[1]).opacity); }
    const h2 = document.querySelector('[role="region"] h2');
    const f = (cv && cv.style.filter) || "";
    const m = f.match(/blur\\(([0-9.]+)px\\)/);
    window.__log.push([Math.round(t*10)/10, +(t-last).toFixed(1), j.progress, s.feature || "", s.featurePhase, v && v.wheels && v.wheels[0] ? v.wheels[0].spin.rotation.x : null, v ? v.wheelRadius : null, m ? +m[1] : 0, h2 ? +getComputedStyle(h2).opacity : 0, content, blue, j.mode]);
    last = t; requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return true;
})()`;

try {
  let t; for (let i = 0; i < 50 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page"); } catch {} if (!t) await sleep(200); }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (e) => { const m = JSON.parse(e.data);
    if (m.method === "Runtime.exceptionThrown") logs.push("EXC " + (m.params.exceptionDetails.exception?.description ?? "").slice(0, 300));
    if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning")) logs.push(m.params.type + " " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url });
  await until(`!!window.__journey && window.__journey.getSnapshot().heroIntroDone && window.__journey.getSnapshot().ready && window.__journey.getSnapshot().live`, 90000);
  await sleep(2000);
  await ev(`[...document.querySelectorAll("button")].find((b) => /Explore the Trip/.test(b.textContent))?.click()`);
  await sleep(3800);
  await ev(LOGGER);
  await mark("logger-start", await snap());

  const step = async (label, action, expect, holdWatchMs = 5000) => {
    const before = await snap();
    await mark(`${label}:input`, { from: before?.f, p: before?.p });
    await action();
    const arrived = await until(`window.__journey.getSnapshot().feature === "${expect}"`, 20000);
    const s1 = await snap();
    await mark(`${label}:presented`, { expect, got: s1?.f, ms: arrived });
    const held = await until(holdIs(expect), 15000);
    await mark(`${label}:hold`, { ms: held });
    await shot(`${label}-hold`);
    // Hold persistence: nothing happens for holdWatchMs without input.
    const p0 = (await snap())?.p;
    await sleep(holdWatchMs);
    const s2 = await snap();
    await mark(`${label}:hold-after-${holdWatchMs}ms`, { f: s2?.f, ph: s2?.ph, dp: s2 ? +(s2.p - p0).toExponential(2) : null });
  };

  await step("01-meet", () => wheel(120), "meet");
  await step("02-planner", () => wheel(120), "planner");
  await step("03-organize", () => wheel(120), "organize");
  await step("04-reverse-to-planner", () => wheel(-120), "planner");
  // Trackpad-style inertia: ~2.2 s of decaying deltas in one continuous gesture.
  await step("05-inertia-burst", async () => { for (let i = 0; i < 44; i++) { await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: W / 2, y: H * 0.6, deltaX: 0, deltaY: Math.max(4, Math.round(140 * Math.pow(0.92, i))) }); await sleep(50); } }, "organize");
  await step("06-keyboard-to-split", async () => { await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 }); }, "split");
  await step("07-touch-to-photos", async () => {
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: W / 2, y: 700 }] });
    for (let y = 680; y >= 420; y -= 20) { await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: W / 2, y }] }); await sleep(16); }
    await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }, "photos");
  // Early gesture: one at 0.4 s (inside the settle window) and one at 1.6 s (mid-animation, before hold).
  await mark("08-chat:input", {});
  await wheel(120);
  await until(`window.__journey.getSnapshot().feature === "chat"`, 20000);
  await mark("08-chat:presented", await snap());
  await sleep(400);
  await wheel(120);
  await mark("08-early-gesture-0.4s", await snap());
  await sleep(900);
  const sMid = await snap();
  await mark("08-before-mid-gesture", sMid);
  await wheel(120);
  await mark("08-mid-gesture-sent", {});
  const toEveryday = await until(`window.__journey.getSnapshot().feature === "everyday"`, 20000);
  await mark("09-everyday:presented-after-mid-gesture", { ms: toEveryday });
  await until(holdIs("everyday"), 15000);
  await mark("09-everyday:hold", {});
  await shot("09-everyday-hold");
  await sleep(5000);
  await mark("09-everyday:hold-after-5000ms", await snap());
  // Return to chat with reverse for its held frame.
  await step("10-reverse-to-chat", () => wheel(-120), "chat", 2500);
  // Reverse at the first board: go back to meet then reverse again.
  const log = await ev(`JSON.stringify(window.__log)`);
  writeFileSync(`${outDir}/frames.json`, log ?? "[]");
  writeFileSync(`${outDir}/events.json`, JSON.stringify(events));
  writeFileSync(`${outDir}/console.json`, JSON.stringify(logs));
  console.log("DONE frames", JSON.parse(log ?? "[]").length, "console", logs.length);
} catch (e) { console.error("ERR", e.message, logs.slice(0, 5)); } finally { ws?.close(); chrome.kill(); }
