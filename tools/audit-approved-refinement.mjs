// Approved refinement QA: direct navigation, all seven boards, mobile menu, reduced motion, and captures.
// usage: node tools/audit-approved-refinement.mjs <baseUrl> <outDir>
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base = "http://127.0.0.1:3000", out = "refinement-audit"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const port = 9650 + Math.floor(Math.random() * 200);
const chrome = spawn(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "tripsil-refine-"))}`,
    "--window-size=1440,900",
    "--ignore-gpu-blocklist",
    "--no-first-run",
    "--hide-scrollbars",
    "about:blank",
  ],
  { stdio: "ignore" },
);

let ws;
let callId = 0;
const pending = new Map();
const consoleMessages = [];
const results = { checks: [], boards: {}, mobile: {}, reducedMotion: {}, console: consoleMessages };

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++callId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return result.result?.value;
};
const until = async (expression, timeout = 30000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return Date.now() - started;
    await sleep(60);
  }
  return -1;
};
const check = (name, pass, detail = null) => {
  results.checks.push({ name, pass: !!pass, detail });
  console.log(pass ? "PASS" : "FAIL", name, detail ?? "");
};
const shot = async (name) => {
  const result = await send("Page.captureScreenshot", { format: "jpeg", quality: 88, captureBeyondViewport: false });
  writeFileSync(join(out, `${name}.jpg`), Buffer.from(result.data, "base64"));
};
const ready = () =>
  until(
    `!!window.__journey && window.__journey.getSnapshot().heroIntroDone && window.__journey.getSnapshot().ready && window.__journey.getSnapshot().live`,
    90000,
  );
const hold = (id) =>
  until(`(() => { const s = window.__journey.getSnapshot(); return s.feature === ${JSON.stringify(id)} && s.featurePhase === "hold"; })()`, 30000);
const state = () => evaluate(`(() => { const j = window.__journey, s = j.getSnapshot(); return { feature:s.feature, phase:s.featurePhase, finale:s.finale, started:s.started, progress:j.progress, mode:j.mode }; })()`);
const clickHeader = (label) =>
  evaluate(`(() => { const el = [...document.querySelectorAll("header a, header button")].find((node) => node.offsetParent && node.textContent.trim() === ${JSON.stringify(label)}); el?.click(); return !!el; })()`);
const activeLabel = () => evaluate(`document.querySelector('header [aria-current="location"]')?.textContent.trim() ?? null`);
const wheel = async (dy) => send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 720, y: 600, deltaX: 0, deltaY: dy });

async function setViewport(width, height, mobile = false) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
}

async function navigateAndCapture(id, index, context = "desktop") {
  await evaluate(`window.__journey.navigateToFeature(${JSON.stringify(id)})`);
  const ms = await hold(id);
  await sleep(500);
  const visual = await evaluate(`(() => {
    const region = document.querySelector('[role="region"]');
    const card = [...document.querySelectorAll('article.board-card')].find((el) => +getComputedStyle(el.children[2]).opacity > .5);
    const copy = region?.querySelector('.feature-copy')?.getBoundingClientRect();
    const board = card?.getBoundingClientRect();
    const shade = region?.querySelector('.feature-shade');
    return {
      eyebrow: region?.querySelector('p')?.textContent.trim(),
      title: region?.querySelector('h2')?.textContent.trim(),
      body: [...(region?.querySelectorAll('p') ?? [])].at(-1)?.textContent.trim(),
      shadeOpacity: shade ? +getComputedStyle(shade).opacity : 0,
      copyInside: !!copy && copy.left >= -1 && copy.right <= innerWidth + 1 && copy.top >= -1 && copy.bottom <= innerHeight + 1,
      boardInside: !!board && board.left >= -2 && board.right <= innerWidth + 2 && board.top >= -2 && board.bottom <= innerHeight + 2,
      repeatedControl: /Continue the journey|keep scrolling/i.test(region?.textContent ?? ''),
      headerGap: board ? Math.round(board.top - (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0)) : null,
      copyGap: board && copy ? Math.round(copy.top - board.bottom) : null,
      canvasFilter: getComputedStyle(document.querySelector('canvas')).filter,
      boardFilter: card ? getComputedStyle(card).filter : null,
      shade: shade ? getComputedStyle(shade).backgroundImage : null,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
    };
  })()`);
  const mobile = context !== "desktop";
  const bucket = mobile ? (results.mobile.boards ??= {}) : results.boards;
  bucket[id] = { ms, ...visual };
  const label = mobile ? `Mobile Board ${id}` : `Board ${id}`;
  check(`${label} reaches hold`, ms >= 0, { ms });
  check(`${label} composition fits`, visual.copyInside && visual.boardInside && !visual.overflow, visual);
  check(`${label} has selective shade`, visual.shadeOpacity > 0.95, visual.shadeOpacity);
  check(`${label} has no repeated journey control`, !visual.repeatedControl);
  if (mobile) {
    check(`${label} clears the header`, visual.headerGap >= 12, visual.headerGap);
    check(`${label} uses the approved balanced board-to-copy gap`, visual.copyGap >= 70 && visual.copyGap <= 122, visual.copyGap);
    check(`${label} keeps the scene selectively softened`, /blur\(/.test(visual.canvasFilter) && visual.boardFilter === "none", {
      canvas: visual.canvasFilter,
      board: visual.boardFilter,
    });
  }
  await shot(`${context}-board-${String(index + 1).padStart(2, "0")}-${id}`);
}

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
  await setViewport(1440, 900, false);
  await send("Page.navigate", { url: `${base}/?debug` });
  check("Desktop hero becomes ready", (await ready()) >= 0);
  await sleep(1800);
  const header = await evaluate(`(() => ({
    labels: [...document.querySelectorAll('header nav[aria-label="Main"] a')].map((el) => el.textContent.trim()),
    download: [...document.querySelectorAll('header button')].some((el) => el.textContent.trim() === 'Download Tripsil App'),
    floatingPause: [...document.querySelectorAll('button')].some((el) => /Pause the journey|Resume the journey/.test(el.getAttribute('aria-label') ?? '')),
    active: document.querySelector('header [aria-current="location"]')?.textContent.trim() ?? null,
  }))()`);
  check("Desktop navigation is exactly Plan, Split, Connect", JSON.stringify(header.labels) === JSON.stringify(["Plan", "Split", "Connect"]), header.labels);
  check("Download CTA remains in header", header.download);
  check("Floating pause/play control is absent", !header.floatingPause);
  check("Hero has no unrelated active nav item", header.active === null, header.active);
  await shot("desktop-navigation-hero");

  check("Hero to Plan click found", await clickHeader("Plan"));
  check("Hero to Plan reaches planner", (await hold("planner")) >= 0, await state());
  check("Plan active on Board 02", (await activeLabel()) === "Plan", await activeLabel());
  check("Plan to Connect click found", await clickHeader("Connect"));
  check("Plan to Connect reaches photos", (await hold("photos")) >= 0, await state());
  check("Connect active on Board 05", (await activeLabel()) === "Connect", await activeLabel());
  await clickHeader("Plan");
  check("Connect back to Plan reaches planner", (await hold("planner")) >= 0, await state());
  await clickHeader("Split");
  check("Plan to Split reaches split", (await hold("split")) >= 0, await state());
  check("Split active on Board 04", (await activeLabel()) === "Split", await activeLabel());
  await clickHeader("Connect");
  check("Split to Connect reaches photos", (await hold("photos")) >= 0, await state());
  await evaluate(`window.__journey.navigateToFeature("everyday")`);
  await hold("everyday");
  check("Split active on Board 07", (await activeLabel()) === "Split", await activeLabel());
  await clickHeader("Plan");
  check("Board 07 back to earlier Plan reaches planner", (await hold("planner")) >= 0, await state());

  // A fresh forward wheel gesture advances exactly once; a reverse gesture returns exactly once.
  await sleep(700);
  await wheel(180);
  check("Normal forward wheel reaches Board 03", (await hold("organize")) >= 0, await state());
  check("Plan active on Board 03", (await activeLabel()) === "Plan", await activeLabel());
  await sleep(700);
  await wheel(-180);
  check("Normal reverse wheel returns to Board 02", (await hold("planner")) >= 0, await state());

  // Rapid destinations must settle on the last requested feature without stale presentation state.
  await clickHeader("Connect");
  await sleep(90);
  await clickHeader("Split");
  await sleep(90);
  await clickHeader("Plan");
  check("Rapid repeated navigation settles on the last target", (await hold("planner")) >= 0, await state());

  const ids = ["meet", "planner", "organize", "split", "photos", "chat", "everyday"];
  for (let i = 0; i < ids.length; i++) await navigateAndCapture(ids[i], i);
  check(
    "Board 07 approved copy is exact",
    results.boards.everyday.eyebrow === "EVERYDAY EXPENSES" &&
      results.boards.everyday.title === "Make everyday expenses simpler." &&
      results.boards.everyday.body === "From coffee and dinner bills to rent and groceries, manage shared expenses effortlessly with Tripsil.",
    results.boards.everyday,
  );

  check("Board to Download click found", await clickHeader("Download Tripsil App"));
  check("Board to Download reaches finale", (await until(`window.__journey.getSnapshot().finale`, 12000)) >= 0, await state());
  await sleep(900);
  await shot("desktop-download-ending");
  const logoClicked = await evaluate(`(() => { const logo = document.querySelector('header a[aria-label*="return to the hero"]'); logo?.click(); return !!logo; })()`);
  check("Logo click found", logoClicked);
  check("Logo returns to original hero without reload", (await until(`!window.__journey.getSnapshot().started`, 12000)) >= 0, await state());

  await until(`window.__journey.getSnapshot().heroIntroDone`, 12000);
  await clickHeader("Split");
  check("Hero to Split reaches Board 04", (await hold("split")) >= 0, await state());
  const boardLogoClicked = await evaluate(`(() => { const logo = document.querySelector('header a[aria-label*="return to the hero"]'); logo?.click(); return !!logo; })()`);
  check("Board logo click found", boardLogoClicked);
  check("Active board returns to the original hero", (await until(`!window.__journey.getSnapshot().started`, 12000)) >= 0, await state());
  await until(`window.__journey.getSnapshot().heroIntroDone`, 12000);
  await clickHeader("Connect");
  check("Hero to Connect reaches Board 05", (await hold("photos")) >= 0, await state());
  await evaluate(`document.querySelector('header a[aria-label*="return to the hero"]')?.click()`);
  await until(`!window.__journey.getSnapshot().started`, 12000);

  // Complete sequential journey: one fresh wheel gesture per stop, natural finale, then the visible
  // Replay the Journey action restores the hero without reloading the document.
  await until(`window.__journey.getSnapshot().heroIntroDone`, 12000);
  await evaluate(`document.querySelector('[data-hero-cta]')?.click()`);
  await sleep(3800);
  const sequentialStops = [];
  for (const id of ["meet", "planner", "organize", "split", "photos", "chat", "everyday"]) {
    await sleep(700);
    await wheel(180);
    if ((await hold(id)) >= 0) sequentialStops.push(id);
  }
  check("Complete sequential journey visits all seven boards", sequentialStops.length === 7, sequentialStops);
  await sleep(700);
  await wheel(180);
  const naturalFinale = await until(`window.__journey.getSnapshot().finale`, 15000);
  await sleep(7200);
  check("Final board continues to the cinematic ending", naturalFinale >= 0, await state());
  const replayClicked = await evaluate(`(() => { const button = [...document.querySelectorAll('button')].find((el) => el.offsetParent && el.textContent.includes('Replay the Journey')); button?.click(); return !!button; })()`);
  check("Replay the Journey action is available", replayClicked);
  check("Cinematic replay restores the original hero", (await until(`!window.__journey.getSnapshot().started`, 12000)) >= 0, await state());

  // Mobile menu and cinematic destinations.
  await setViewport(390, 844, true);
  await send("Page.navigate", { url: `${base}/?debug` });
  check("Mobile hero becomes ready", (await ready()) >= 0);
  await sleep(1200);
  await shot("mobile-390-hero");
  await evaluate(`document.querySelector('header button[aria-label="Open menu"]')?.click()`);
  await sleep(250);
  const mobileMenu = await evaluate(`(() => ({
    labels: [...document.querySelectorAll('nav[aria-label="Main (mobile)"] a')].map((el) => el.textContent.trim()),
    open: document.documentElement.dataset.menu === 'open',
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
  }))()`);
  check("Mobile menu exposes the same three destinations", mobileMenu.open && JSON.stringify(mobileMenu.labels) === JSON.stringify(["Plan", "Split", "Connect"]), mobileMenu);
  check("Mobile header has no horizontal overflow", !mobileMenu.overflow, mobileMenu);
  await shot("mobile-390-navigation-menu");
  await evaluate(`document.querySelector('nav[aria-label="Main (mobile)"] a[href="#planner"]')?.click()`);
  check("Mobile Plan closes menu and reaches Board 02", (await hold("planner")) >= 0 && (await evaluate(`document.documentElement.dataset.menu !== 'open'`)), await state());
  for (let i = 0; i < ids.length; i++) await navigateAndCapture(ids[i], i, "mobile-390");

  // Reduced motion keeps direct navigation functional and settles immediately.
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await setViewport(1440, 900, false);
  await send("Page.navigate", { url: `${base}/?debug` });
  check("Reduced-motion hero becomes ready", (await ready()) >= 0);
  await clickHeader("Connect");
  const reducedMs = await hold("photos");
  const reducedState = await state();
  results.reducedMotion = { ms: reducedMs, state: reducedState };
  check("Reduced-motion Connect navigation reaches Board 05", reducedMs >= 0, results.reducedMotion);

  const runtimeErrors = consoleMessages.filter((message) => !/favicon|Download the React DevTools|THREE\.Clock: This module has been deprecated/i.test(message));
  check("No browser console errors or warnings", runtimeErrors.length === 0, runtimeErrors);
} catch (error) {
  console.error("AUDIT ERROR", error);
  results.fatal = String(error?.stack ?? error);
} finally {
  writeFileSync(join(out, "results.json"), JSON.stringify(results, null, 2));
  ws?.close();
  chrome.kill();
}
