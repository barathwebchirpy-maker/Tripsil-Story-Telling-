// Mobile touch audit: real CDP touch gestures for journey advance/reverse and menu input ownership.
// usage: node tools/audit-mobile-touch.mjs <baseUrl> <out.json>
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base = "http://127.0.0.1:3000", out = "mobile-touch-audit.json"] = process.argv.slice(2);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const port = 9550 + Math.floor(Math.random() * 100);
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "tripsil-touch-"))}`,
    "--window-size=390,844",
    "--ignore-gpu-blocklist",
    "--no-first-run",
    "--hide-scrollbars",
    "about:blank",
  ],
  { stdio: "ignore" },
);

let ws;
let id = 0;
const pending = new Map();
const checks = [];
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const call = ++id;
    pending.set(call, { resolve, reject });
    ws.send(JSON.stringify({ id: call, method, params }));
  });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
const until = async (expression, timeout = 30000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return Date.now() - started;
    await sleep(60);
  }
  return -1;
};
const check = (name, pass, detail) => {
  checks.push({ name, pass: !!pass, detail });
  console.log(pass ? "PASS" : "FAIL", name, detail ?? "");
};
const touch = async (fromY, toY, x = 195) => {
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: fromY, radiusX: 2, radiusY: 2, force: 1, id: 1 }] });
  await sleep(80);
  await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: toY, radiusX: 2, radiusY: 2, force: 1, id: 1 }] });
  await sleep(80);
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};

try {
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    try {
      target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((entry) => entry.type === "page");
    } catch {}
    if (!target) await sleep(200);
  }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => (ws.onopen = resolve));
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const promise = pending.get(message.id);
      pending.delete(message.id);
      message.error ? promise.reject(new Error(message.error.message)) : promise.resolve(message.result);
    }
  };
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Page.navigate", { url: `${base}/?debug&device=mobile&menuAudit=1` });
  await sleep(500);
  check("Mobile hero ready", (await until(`!!window.__journey && window.__journey.getSnapshot().heroIntroDone && window.__journey.getSnapshot().ready`, 90000)) >= 0);

  await evaluate(`document.querySelector('[data-hero-cta]')?.click()`);
  await sleep(3800);
  await touch(700, 600);
  check("Up-swipe advances to Board 01", (await until(`window.__journey.getSnapshot().feature === "meet" && window.__journey.getSnapshot().featurePhase === "hold"`)) >= 0);
  await sleep(900);
  await touch(700, 600);
  check("Fresh up-swipe advances exactly one board", (await until(`window.__journey.getSnapshot().feature === "planner" && window.__journey.getSnapshot().featurePhase === "hold"`)) >= 0);
  await sleep(900);
  await touch(520, 650);
  check("Down-swipe returns exactly one board", (await until(`window.__journey.getSnapshot().feature === "meet" && window.__journey.getSnapshot().featurePhase === "hold"`)) >= 0);

  await send("Page.navigate", { url: `${base}/?debug&device=mobile&menuAudit=2` });
  await sleep(500);
  await until(`!!window.__journey && window.__journey.getSnapshot().heroIntroDone && window.__journey.getSnapshot().ready`, 90000);
  await evaluate(`document.querySelector('header button[aria-label="Open menu"]')?.click()`);
  await until(`document.documentElement.dataset.menu === "open"`, 3000);
  const before = await evaluate(`JSON.stringify({ started: window.__journey.getSnapshot().started, progress: window.__journey.progress, menu: document.documentElement.dataset.menu })`);
  await touch(260, 160);
  await sleep(500);
  const inside = await evaluate(`JSON.stringify({ started: window.__journey.getSnapshot().started, progress: window.__journey.progress, menu: document.documentElement.dataset.menu })`);
  check("Open mobile menu owns swipe input", before === JSON.stringify({ started: false, progress: 0, menu: "open" }) && inside === before, { before, inside });
  await touch(760, 560);
  await sleep(800);
  const after = await evaluate(`JSON.stringify({ started: window.__journey.getSnapshot().started, progress: window.__journey.progress, menu: document.documentElement.dataset.menu })`);
  check("Outside touch closes the menu without driving the journey", after === JSON.stringify({ started: false, progress: 0 }), { after });
} finally {
  writeFileSync(out, JSON.stringify({ checks, passed: checks.filter((entry) => entry.pass).length, failed: checks.filter((entry) => !entry.pass).length }, null, 2));
  ws?.close();
  chrome.kill();
}
