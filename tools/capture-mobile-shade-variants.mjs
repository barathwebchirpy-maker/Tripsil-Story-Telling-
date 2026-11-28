// Visual diagnostic: capture the same mobile feature stop at several shade strengths.
// usage: node tools/capture-mobile-shade-variants.mjs <baseUrl> <outDir>
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base = "http://127.0.0.1:3000", out = "shade-variants"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const port = 9850 + Math.floor(Math.random() * 100);
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "tripsil-shade-"))}`,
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
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const call = ++id;
    pending.set(call, { resolve, reject });
    ws.send(JSON.stringify({ id: call, method, params }));
  });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
const until = async (expression, timeout = 90000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return true;
    await sleep(60);
  }
  return false;
};
const shot = async (name) => {
  const result = await send("Page.captureScreenshot", { format: "jpeg", quality: 90, captureBeyondViewport: false });
  writeFileSync(join(out, `${name}.jpg`), Buffer.from(result.data, "base64"));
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
  await send("Page.navigate", { url: `${base}/?debug&device=mobile` });
  await until(`!!window.__journey && window.__journey.getSnapshot().heroIntroDone && window.__journey.getSnapshot().ready`);
  await evaluate(`window.__journey.navigateToFeature("planner")`);
  await until(`window.__journey.getSnapshot().feature === "planner" && window.__journey.getSnapshot().featurePhase === "hold"`, 30000);
  await sleep(600);
  for (const amount of [0.5, 0.38, 0.28, 0.18]) {
    await evaluate(`document.querySelector('.feature-shade').style.setProperty('--shade-bottom', '${amount}')`);
    await sleep(120);
    await shot(`shade-${String(amount).replace('.', '-')}`);
  }
  await evaluate(`document.querySelector('.feature-shade').style.opacity = '0'`);
  await shot("shade-none");
} finally {
  ws?.close();
  chrome.kill();
}
