// Lab performance measurement (Stage 8) over the Chrome DevTools Protocol — no Lighthouse dependency.
// usage: node tools/perf/measure.mjs <url> <out.json> <profile: desktop|mobile> [browser=chrome|edge]
//
// Cold load in a fresh profile. Reports: transfer sizes by resource type (encoded bytes), FCP, LCP,
// CLS (excluding input-driven shifts), long tasks + TBT (FCP → hero ready, Lighthouse-style), time to
// interactive hero (journey ready + live), 3D asset durations, idle/drive frame times, JS heap.
// Lab data only: INP needs real-user field data and is NOT measured here.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url, out, profile = "desktop", browser = "chrome"] = process.argv.slice(2);
const exe = browser === "edge" ? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" : "C:/Program Files/Google/Chrome/Application/chrome.exe";
const P = profile === "mobile" ? { w: 390, h: 844, dpr: 3, mobile: true, cpu: 4, net: { latency: 150, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 } } : { w: 1600, h: 900, dpr: 1, mobile: false, cpu: 1, net: null };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9700 + Math.floor(Math.random() * 250);
const chrome = spawn(exe, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "pf-"))}`, `--window-size=${P.w},${P.h}`, "--ignore-gpu-blocklist", "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
let ws, id = 0;
const pending = new Map();
const req = new Map();
const send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async (e) => { const r = await Promise.race([send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }), sleep(20000).then(() => null)]); return r?.result?.value; };
const until = async (e, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(e)) return Date.now() - t; await sleep(50); } return -1; };
const logs = [];

const OBS = `(() => {
  window.__pf = { lcp: [], cls: 0, shifts: [], lt: [], fcp: null };
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__pf.lcp.push({ t: Math.round(e.startTime), size: e.size, el: e.element ? (e.element.tagName + (e.element.id ? "#" + e.element.id : "") + (e.element.className && typeof e.element.className === "string" ? "." + e.element.className.split(" ").slice(0, 2).join(".") : "")) : (e.url || "") }))).observe({ type: "largest-contentful-paint", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) { window.__pf.cls += e.value; window.__pf.shifts.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), src: (e.sources || []).map((s) => s.node && s.node.nodeName).join(",") }); } })).observe({ type: "layout-shift", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__pf.lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.name === "first-contentful-paint") window.__pf.fcp = Math.round(e.startTime); })).observe({ type: "paint", buffered: true }); } catch {}
})();`;

try {
  let t;
  for (let i = 0; i < 60 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page"); } catch {} if (!t) await sleep(200); }
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method === "Network.requestWillBeSent") req.set(m.params.requestId, { url: m.params.request.url, type: m.params.type, t0: m.params.timestamp });
    if (m.method === "Network.responseReceived") { const r = req.get(m.params.requestId); if (r) { r.type = m.params.type; r.mime = m.params.response.mimeType; r.status = m.params.response.status; r.fromCache = m.params.response.fromDiskCache; } }
    if (m.method === "Network.loadingFinished") { const r = req.get(m.params.requestId); if (r) { r.bytes = m.params.encodedDataLength; r.t1 = m.params.timestamp; } }
    if (m.method === "Runtime.exceptionThrown") logs.push("EXC " + (m.params.exceptionDetails.exception?.description ?? "").slice(0, 200));
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
  };
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Performance.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setDeviceMetricsOverride", { width: P.w, height: P.h, deviceScaleFactor: P.dpr, mobile: P.mobile });
  if (P.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  if (P.cpu > 1) await send("Emulation.setCPUThrottlingRate", { rate: P.cpu });
  if (P.net) await send("Network.emulateNetworkConditions", { offline: false, ...P.net });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: OBS });
  const navStart = Date.now();
  await send("Page.navigate", { url });
  const heroText = await until(`!!document.querySelector("h1") && getComputedStyle(document.querySelector("h1")).opacity > 0.9`, 60000);
  const ready = await until(`!!window.__journey && window.__journey.getSnapshot().ready && window.__journey.getSnapshot().live && window.__journey.getSnapshot().heroIntroDone`, 120000);
  const readyAt = Date.now() - navStart;
  await sleep(1500);
  const vitals = JSON.parse(await ev(`JSON.stringify(window.__pf)`));
  const nav = JSON.parse(await ev(`JSON.stringify(performance.getEntriesByType("navigation")[0])`));
  // TBT between FCP and hero ready (load window), Lighthouse-style (sum of long task excess over 50 ms).
  const fcp = vitals.fcp ?? 0;
  const tbt = vitals.lt.filter(([s]) => s >= fcp && s <= readyAt).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
  // Idle hero frame times (5 s), then a drive to Board 01 (cinematic).
  const frames = async (ms) => JSON.parse(await ev(`new Promise((res) => { const a = []; let last = performance.now(); const end = last + ${ms}; const loop = (t) => { a.push(+(t - last).toFixed(1)); last = t; if (t < end) requestAnimationFrame(loop); else res(JSON.stringify(a)); }; requestAnimationFrame(loop); })`));
  const stat = (a) => { const s = [...a].sort((x, y) => x - y); return { n: s.length, median: s[s.length >> 1], p95: s[Math.floor(s.length * 0.95)], over50: s.filter((x) => x > 50).length, fps: +(1000 / (a.reduce((x, y) => x + y, 0) / a.length)).toFixed(1) }; };
  const idle = stat(await frames(5000));
  await ev(`[...document.querySelectorAll("button")].find((b) => /Explore the Trip/.test(b.textContent))?.click()`);
  const drivePromise = frames(9000);
  await sleep(3800);
  await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: P.w / 2, y: P.h * 0.6, deltaX: 0, deltaY: 120 });
  const drive = stat(await drivePromise);
  const metrics = (await send("Performance.getMetrics")).metrics;
  const mget = (k) => metrics.find((x) => x.name === k)?.value;
  const res = [...req.values()].filter((r) => r.bytes != null);
  const byType = {};
  for (const r of res) {
    const k = /\.(glb|gltf)(\?|$)/.test(r.url) ? "3d-model" : /\.(hdr|exr|ktx2|basis)(\?|$)/.test(r.url) ? "3d-texture" : /decoders\//.test(r.url) ? "decoder" : r.type || "Other";
    (byType[k] ??= { count: 0, kb: 0 }).count++;
    byType[k].kb += r.bytes / 1024;
  }
  for (const k in byType) byType[k].kb = Math.round(byType[k].kb);
  const top = res.sort((a, b) => b.bytes - a.bytes).slice(0, 14).map((r) => ({ url: r.url.replace(/^https?:\/\/[^/]+/, ""), kb: Math.round(r.bytes / 1024), type: r.type, ms: r.t1 && r.t0 ? Math.round((r.t1 - r.t0) * 1000) : null }));
  const models = res.filter((r) => /\.glb/.test(r.url)).map((r) => ({ url: r.url.replace(/^https?:\/\/[^/]+/, ""), kb: Math.round(r.bytes / 1024), ms: Math.round((r.t1 - r.t0) * 1000) }));
  const report = {
    profile, browser, url, when: new Date().toISOString(),
    lab: { fcp: vitals.fcp, lcp: vitals.lcp.at(-1), lcpCandidates: vitals.lcp, cls: +vitals.cls.toFixed(4), shifts: vitals.shifts, tbtLoad: tbt, longTasks: vitals.lt.length, longest: Math.max(0, ...vitals.lt.map((x) => x[1])), heroTextVisibleMs: heroText, heroReadyMs: readyAt, domContentLoaded: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd) },
    transfer: { totalKB: Math.round(res.reduce((a, r) => a + r.bytes, 0) / 1024), requests: res.length, byType, top, models },
    frames: { idleHero: idle, exploreAndDrive: drive },
    memory: { jsHeapMB: +(mget("JSHeapUsedSize") / 1048576).toFixed(1), nodes: mget("Nodes"), listeners: mget("JSEventListeners") },
    exceptions: logs,
  };
  writeFileSync(out, JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ profile, browser, fcp: report.lab.fcp, lcp: report.lab.lcp, cls: report.lab.cls, tbt, heroReady: readyAt, totalKB: report.transfer.totalKB, byType, idle, drive, heap: report.memory.jsHeapMB, exc: logs.length }));
} catch (e) {
  console.error("ERR", e.message);
} finally {
  ws?.close();
  chrome.kill();
}
