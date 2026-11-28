// Focused feature-stop geometry and screenshot audit.
// usage: node tools/audit-mobile-balance.mjs <baseUrl> <outDir> [width] [height]
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base = "http://127.0.0.1:3000", out = "mobile-balance-audit", widthArg = "390", heightArg = "844"] = process.argv.slice(2);
const width = Number(widthArg);
const height = Number(heightArg);
const mobile = width < 640 && width < height;
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const port = 9450 + Math.floor(Math.random() * 100);
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "tripsil-balance-"))}`,
    `--window-size=${width},${height}`,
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
const consoleMessages = [];
const results = { viewport: { width, height, mobile }, boards: {}, console: consoleMessages };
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
    if (message.method === "Runtime.exceptionThrown") consoleMessages.push(`exception: ${message.params.exceptionDetails.exception?.description ?? "unknown"}`);
    if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) {
      consoleMessages.push(`${message.params.type}: ${message.params.args.map((arg) => arg.value ?? arg.description).join(" ")}`);
    }
    if (message.id && pending.has(message.id)) {
      const promise = pending.get(message.id);
      pending.delete(message.id);
      message.error ? promise.reject(new Error(message.error.message)) : promise.resolve(message.result);
    }
  };
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await send("Page.navigate", { url: `${base}/?debug&device=${mobile ? "mobile" : "desktop"}` });
  results.readyMs = await until(`!!window.__journey && window.__journey.getSnapshot().heroIntroDone && window.__journey.getSnapshot().ready && window.__journey.getSnapshot().live`, 90000);

  const ids = ["meet", "planner", "organize", "split", "photos", "chat", "everyday"];
  for (let index = 0; index < ids.length; index++) {
    const boardId = ids[index];
    await evaluate(`window.__journey.navigateToFeature(${JSON.stringify(boardId)})`);
    const arrivalMs = await until(`window.__journey.getSnapshot().feature === ${JSON.stringify(boardId)} && window.__journey.getSnapshot().featurePhase === "hold"`);
    await sleep(650);
    const geometry = await evaluate(`(() => {
      const rect = (node) => { const r = node?.getBoundingClientRect(); return r ? { top:+r.top.toFixed(2), right:+r.right.toFixed(2), bottom:+r.bottom.toFixed(2), left:+r.left.toFixed(2), width:+r.width.toFixed(2), height:+r.height.toFixed(2) } : null; };
      const region = document.querySelector('[role="region"]');
      const card = [...document.querySelectorAll('article.board-card')].find((node) => +getComputedStyle(node.children[2]).opacity > .5);
      const copy = region?.querySelector('.feature-copy');
      const board = rect(card), text = rect(copy), header = rect(document.querySelector('header'));
      const shade = region?.querySelector('.feature-shade');
      return {
        board, text, header,
        boardHeaderGap: board && header ? +(board.top - header.bottom).toFixed(2) : null,
        boardTextGap: board && text ? +(text.top - board.bottom).toFixed(2) : null,
        bottomBreathingSpace: text ? +(innerHeight - text.bottom).toFixed(2) : null,
        copyTopVariable: shade ? getComputedStyle(shade).getPropertyValue('--copy-top').trim() : null,
        shadeBottom: shade ? getComputedStyle(shade).getPropertyValue('--shade-bottom').trim() : null,
        shadeImage: shade ? getComputedStyle(shade).backgroundImage : null,
        canvasFilter: getComputedStyle(document.querySelector('canvas')).filter,
        boardFilter: card ? getComputedStyle(card).filter : null,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        textInside: !!text && text.top >= 0 && text.bottom <= innerHeight + 1 && text.left >= -1 && text.right <= innerWidth + 1,
        boardInside: !!board && board.top >= 0 && board.bottom <= innerHeight + 1 && board.left >= -2 && board.right <= innerWidth + 2,
        title: region?.querySelector('h2')?.textContent.trim() ?? null,
      };
    })()`);
    results.boards[boardId] = { arrivalMs, ...geometry };
    await shot(`${width}x${height}-board-${String(index + 1).padStart(2, "0")}-${boardId}`);
    console.log(boardId, JSON.stringify({ gap: geometry.boardTextGap, top: geometry.text?.top, bottom: geometry.text?.bottom, breathing: geometry.bottomBreathingSpace, shade: geometry.shadeBottom, fits: geometry.textInside && geometry.boardInside && !geometry.overflow }));
  }
} finally {
  writeFileSync(join(out, "results.json"), JSON.stringify(results, null, 2));
  ws?.close();
  chrome.kill();
}
