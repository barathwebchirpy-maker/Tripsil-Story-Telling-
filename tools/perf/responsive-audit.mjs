// Responsive audit (Stage 8): hero, Board 01, Board 04 and the ending at each viewport, with automated
// overflow / overlap / clipping checks. usage: node tools/perf/responsive-audit.mjs <baseUrl> <outDir> [w×h,...]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base, out, list] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const VIEWPORTS = (list ?? "320x568,360x780,375x667,390x844,414x896,430x932,768x1024,820x1180,1024x768,1280x800,1366x768,1440x900,1920x1080,844x390,932x430")
  .split(",")
  .map((s) => s.split("x").map(Number));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHECKS = `(() => {
  const vw = innerWidth, vh = innerHeight;
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null; };
  const vis = (el) => el && +getComputedStyle(el).opacity > 0.05 && getComputedStyle(el).visibility !== "hidden";
  const hit = (a, b) => a && b && a.l < b.r - 2 && b.l < a.r - 2 && a.t < b.b - 2 && b.t < a.b - 2;
  const issues = [];
  if (document.documentElement.scrollWidth > vw + 1) issues.push("horizontal overflow " + document.documentElement.scrollWidth);
  const s = window.__journey ? window.__journey.getSnapshot() : {};
  // Text elements that must be fully inside the viewport when visible.
  const must = [...document.querySelectorAll("h1, h2, [data-hero-cta], #download a, #download button, [role=region] p, [role=region] button, header a, header button")].filter(vis);
  for (const el of must) { const r = R(el); if (!r) continue; if (r.l < -1 || r.r > vw + 1 || r.b > vh + 1 || r.t < -1) issues.push("clipped: " + (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40) + " " + JSON.stringify([Math.round(r.l), Math.round(r.t), Math.round(r.r), Math.round(r.b)])); }
  if (!s.started) {
    const notes = [...document.querySelectorAll(".chat-note")].filter(vis).map(R).filter(Boolean);
    const h1 = R(document.querySelector("h1")), cta = R(document.querySelector("[data-hero-cta]")), logo = R(document.getElementById("hero-logo-slot")), sub = R(document.querySelector("h1")?.parentElement?.nextElementSibling);
    for (const n of notes) for (const [name, r] of [["headline", h1], ["cta", cta], ["logo", logo], ["subline", sub]]) if (hit(n, r)) issues.push("chat note overlaps " + name);
  }
  if (s.feature && s.featurePhase === "hold") {
    const card = [...document.querySelectorAll("article.board-card")].map((c) => ({ c, r: R(c) })).find((x) => x.r && +getComputedStyle(x.c.children[2]).opacity > 0.5);
    const copy = R(document.querySelector("[role=region] .feature-copy"));
    if (card && copy && hit(card.r, copy)) issues.push("feature copy overlaps board");
    if (card) { const r = card.r; if (r.l < -2 || r.r > vw + 2 || r.t < 0 || r.b > vh + 2) issues.push("board outside viewport " + JSON.stringify([Math.round(r.l), Math.round(r.t), Math.round(r.r), Math.round(r.b)])); }
    window.__boardScale = card ? card.r.w / 1000 : null;
    if (card) for (const m of card.c.querySelectorAll(".cm-item")) if (m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth + 1) issues.push("product module overflows its card");
    if (card) { const cr = card.c.children[2].firstElementChild?.firstElementChild?.getBoundingClientRect?.(); const br = card.c.getBoundingClientRect(); if (cr && (cr.left < br.left - 1 || cr.right > br.right + 1 || cr.top < br.top - 1 || cr.bottom > br.bottom + 1)) issues.push("compact modules exceed the board"); }
  }
  return JSON.stringify({ issues, boardScale: window.__boardScale ?? null });
})()`;

async function run([w, h]) {
  const port = 9900 + Math.floor(Math.random() * 90);
  const mobile = w < 1024 && w < h ? true : w <= 932 && h <= 430;
  const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "ra-"))}`, `--window-size=${w},${h}`, "--ignore-gpu-blocklist", "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  let ws, id = 0;
  const pending = new Map();
  const send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  const ev = async (e) => { const r = await Promise.race([send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }), sleep(8000).then(() => null)]); return r?.result?.value; };
  const until = async (e, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(e)) return true; await sleep(60); } return false; };
  const shot = async (name) => { const r = await Promise.race([send("Page.captureScreenshot", { format: "jpeg", quality: 80 }), sleep(9000).then(() => null)]); if (r) writeFileSync(`${out}/${w}x${h}-${name}.jpg`, Buffer.from(r.data, "base64")); };
  const res = { w, h, mobile, steps: {} };
  try {
    let t;
    for (let i = 0; i < 60 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page"); } catch {} if (!t) await sleep(200); }
    ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
    if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await send("Page.navigate", { url: `${base}/?debug` });
    await until(`!!window.__journey && window.__journey.getSnapshot().heroIntroDone && window.__journey.getSnapshot().ready && window.__journey.getSnapshot().live`, 90000);
    await sleep(2600);
    await shot("1-hero");
    res.steps.hero = JSON.parse(await ev(CHECKS));
    await ev(`document.querySelector("[data-hero-cta]").click()`);
    await sleep(3800);
    await ev(`window.__journey.impulse(400)`);
    await until(`(() => { const s = window.__journey.getSnapshot(); return s.feature === "meet" && s.featurePhase === "hold"; })()`, 30000);
    await sleep(700);
    await shot("2-board01");
    res.steps.board01 = JSON.parse(await ev(CHECKS));
    await ev(`window.__journey.exitFeature("forward")`);
    await until(`window.__journey.getSnapshot().feature === null`, 5000);
    await ev(`window.__journey.focusBoard("split")`);
    await until(`(() => { const s = window.__journey.getSnapshot(); return s.feature === "split" && s.featurePhase === "hold"; })()`, 30000);
    await sleep(700);
    await shot("3-board04");
    res.steps.board04 = JSON.parse(await ev(CHECKS));
    await ev(`window.__journey.jumpToFinale()`);
    await sleep(1800);
    await shot("4-ending");
    res.steps.ending = JSON.parse(await ev(CHECKS));
  } catch (e) {
    res.error = e.message;
  } finally {
    ws?.close();
    chrome.kill();
  }
  return res;
}

const all = [];
for (const v of VIEWPORTS) {
  const r = await run(v);
  all.push(r);
  const n = Object.values(r.steps).reduce((a, s) => a + s.issues.length, 0);
  console.log(`${r.w}x${r.h}`, n ? `${n} issue(s)` : "ok", JSON.stringify(Object.fromEntries(Object.entries(r.steps).map(([k, s]) => [k, s.issues.length ? s.issues : s.boardScale ?? "ok"]))), r.error ?? "");
}
writeFileSync(`${out}/audit.json`, JSON.stringify(all, null, 1));
