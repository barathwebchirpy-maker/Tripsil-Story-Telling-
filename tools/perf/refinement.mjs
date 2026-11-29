// Local production QA. Provide Playwright via NODE_PATH if it is installed outside the checkout.
// node tools/perf/refinement.mjs loads|boards|trace|hero|live|regression <output-dir> desktop|mobile [URL]
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { platform, arch, cpus } from "node:os";

const { chromium, firefox, webkit, devices } = createRequire(import.meta.url)("playwright");
const [task, dir, profile = "desktop", base = "http://127.0.0.1:3027"] = process.argv.slice(2);
const mobile = profile === "mobile";
const viewport = mobile ? { width: 390, height: 844 } : { width: 1920, height: 912 };
const url = new URL("?debug", base).href;
const ids = ["meet", "planner", "organize", "split", "photos", "chat", "everyday"];
const save = (file, obj) => writeFileSync(join(dir, file), JSON.stringify(obj, null, 1));
mkdirSync(dir, { recursive: true });

// Input-independent observations. No forced layout or screenshot during timed runs.
function observe() {
  const p = window.audit = { lcp: [], shifts: [], tasks: [], states: [], frames: [], times: {} };
  for (const [type, collect] of [
    ["largest-contentful-paint", e => p.lcp.push([e.startTime, e.element?.tagName, e.size])],
    ["layout-shift", e => { if (!e.hadRecentInput) p.shifts.push([e.startTime, e.value]); }],
    ["longtask", e => p.tasks.push([e.startTime, e.duration])],
  ]) {
    if (PerformanceObserver.supportedEntryTypes.includes(type))
      new PerformanceObserver(list => list.getEntries().forEach(collect)).observe({ type, buffered: true });
  }
  let installed = false, lastState = "", prev = 0, smooth = 0;
  function state() {
    const s = window.__journey.getSnapshot(), t = performance.now();
    if (s.ready && s.live) p.times.scene ??= t;
    if (s.heroIntroDone) p.times.intro ??= t;
    const key = [s.epoch, s.started, s.arrived, s.feature, s.featurePhase, s.finale].join("|");
    if (key !== lastState) {
      p.states.push({ t, epoch: s.epoch, started: s.started, arrived: s.arrived, id: s.feature, phase: s.featurePhase, finale: s.finale });
      lastState = key;
    }
  }
  function frame(t) {
    if (!installed && window.__journey) { installed = true; window.__journey.subscribe(state); state(); }
    if (!p.times.cta && document.querySelector("[data-hero-cta]:enabled")) p.times.cta = t;
    if (prev) {
      const dt = t - prev;
      p.frames.push([t, +dt.toFixed(2)]);
      smooth = p.times.scene && p.times.cta && dt <= 34 ? smooth + 1 : 0;
      if (smooth === 3) p.times.smooth ??= t;
    }
    prev = t;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
const engine = process.argv[6] ?? "chromium";
const browser = engine === "chromium" ? await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist"] }) : await ({ firefox, webkit }[engine]).launch();
const settings = { ...(mobile ? devices[engine === "webkit" ? "iPhone 13" : "Pixel 7"] : {}), viewport, deviceScaleFactor: mobile ? 2 : 1 };
const env = { browser: browser.version(), os: platform() + " " + arch(), cpu: cpus()[0]?.model, profile, viewport, dpr: settings.deviceScaleFactor, url };
const create = async () => {
  const context = await browser.newContext(settings);
  await context.addInitScript(observe);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 400)); });
  const cdp = engine === "chromium" ? await context.newCDPSession(page) : null;
  await cdp?.send("Performance.enable");
  return { context, page, cdp, errors };
};
const wait = (page, fn, arg, timeout = 90000) => page.waitForFunction(fn, arg, { timeout, polling: 100 });
const ready = page => wait(page, () => window.audit.times.scene && window.audit.times.intro && window.audit.times.cta);
const snap = (page, name) => page.screenshot({ path: join(dir, name + ".jpg"), type: "jpeg", quality: 84, timeout: 20000 });
const get = page => page.evaluate(() => {
  const p = window.audit, renderer = window.__three?.gl;
  const entries = performance.getEntriesByType("resource").map(e => ({ url: e.name.replace(location.origin, ""), start: e.startTime, end: e.responseEnd, transfer: e.transferSize, encoded: e.encodedBodySize, decoded: e.decodedBodySize }));
  const marks = [...performance.getEntriesByType("mark"), ...performance.getEntriesByType("measure")].map(e => [e.name, e.startTime, e.duration]);
  const ext = renderer?.getContext().getExtension("WEBGL_debug_renderer_info");
  const arrays=new Set(), maps=new Set();
  window.__three?.scene.traverse(o=>{
    if(o.geometry) { for(const a of Object.values(o.geometry.attributes)) if(a.array) arrays.add(a.array.buffer);
      if(o.geometry.index?.array) arrays.add(o.geometry.index.array.buffer); }
    for(const m of Array.isArray(o.material)?o.material:[o.material]) if(m) for(const t of Object.values(m)) if(t?.isTexture && t.image?.width) maps.add(t);
  });
  const estimate={attributeBufferBytes:[...arrays].reduce((n,a)=>n+a.byteLength,0), textureBaseLevelRGBA8Bytes:[...maps].reduce((n,t)=>n+t.image.width*t.image.height*4,0)};
  return { ...p, entries, marks, stats: window.__perf, estimate, gpu: ext && renderer.getContext().getParameter(ext.UNMASKED_RENDERER_WEBGL), dpr: renderer?.getPixelRatio(), fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime };
});
function distribution(values) {
  const sorted = [...values].sort((a,b) => a-b);
  const q = p => sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] ?? null;
  return { n: values.length, median: q(.5), p95: q(.95), p99: q(.99), over50: values.filter(v => v > 50).length, max: q(1) };
}
function loadStats(raw) {
  const until = raw.times.scene;
  const tasks = raw.tasks.filter(([t]) => t >= raw.fcp && t < until);
  const transfer = raw.entries.filter(e => e.end <= until);
  return { fcp: raw.fcp, lcp: raw.lcp.at(-1)?.[0], cls: raw.shifts.reduce((s, e) => s + e[1], 0), ...raw.times,
    blocking: tasks.reduce((s,[,d]) => s + Math.max(0, d-50),0), longTasks: tasks.length,
    resourceBytesAtScene: transfer.reduce((s,e) => s+e.transfer,0), resourcesAtScene: transfer.length,
    idle: distribution(raw.frames.filter(([t]) => t > Math.max(until,raw.times.intro)+500).map(f => f[1])), renderer: raw.stats };
}
async function loads() {
  const pair = task === "pair" ? Number(process.argv[7]) : 0;
  const prior = join(dir,"loads.json");
  const runs = pair > 1 && existsSync(prior) ? JSON.parse(readFileSync(prior,"utf8")).runs.filter(r=>r.run!==pair) : [];
  for (let i = pair || 1; i <= (pair || 3); i++) {
    const { context, page, errors } = await create();
    try {
      for (const cache of ["cold","warm"]) {
        // Repeat navigation in the same HTTP-cache context. A new context starts the next cold pair.
        if (cache === "warm") await page.goto("about:blank");
        await page.goto(url, { waitUntil: "commit" });
        await ready(page);
        await page.waitForTimeout(3200);
        const raw = await get(page), summary = loadStats(raw);
        save(`load-${cache}-${i}.json`, { env, errors: [...errors], raw, summary });
        runs.push({ cache, run: i, ...summary });
        save("loads.json", { env, runs });
        console.log(profile, cache, i, "scene", Math.round(summary.scene), "cta", Math.round(summary.cta), "blocking", Math.round(summary.blocking), "p95", summary.idle.p95);
      }
    } finally { await context.close(); }
  }
}

async function geometry(page, id) {
  return page.evaluate(id => {
    const rect = el => { const r = el?.getBoundingClientRect(); return r && { x:r.x, y:r.y, width:r.width, height:r.height, bottom:r.bottom, right:r.right }; };
    const card = document.querySelector(`[data-board-card="${id}"] article`);
    const shade = document.querySelector(".feature-shade");
    return { board: rect(card), copy: rect(document.querySelector(".feature-copy")), filter: getComputedStyle(document.querySelector("canvas")).filter,
      gradient: shade && getComputedStyle(shade).backgroundImage, overflow: document.documentElement.scrollWidth > innerWidth,
      cells: card?.lastElementChild?.childElementCount, imagesReady: [...(card?.querySelectorAll("img") ?? [])].every(el => el.complete && el.naturalWidth > 0), stats: window.__perf };
  }, id);
}
const atHold = (page,id) => wait(page, id => window.__journey?.getSnapshot().feature === id && window.__journey.getSnapshot().featurePhase === "hold", id, 45000);
async function travel(page, id, input, label) {
  const start = await page.evaluate(() => performance.now());
  if (input === "direct") await page.evaluate(id => window.__journey.navigateToFeature(id), id);
  else if (input === "reverse") await page.keyboard.press("ArrowUp");
  else await page.mouse.wheel(0,240);
  await atHold(page,id);
  const segment = await page.evaluate(({ start,id }) => {
    const p = window.audit, states = p.states.filter(s => s.t >= start && s.id === id);
    const arrival = states.find(s => s.phase === "reveal")?.t ?? states[0]?.t;
    const pixel = states.find(s => s.phase === "pixel")?.t;
    const end = states.find(s => s.phase === "hold")?.t;
    return { start, arrival, pixel, end, frames:p.frames.filter(([t]) => t >= start && t <= end), tasks:p.tasks.filter(([t]) => t >= start && t <= end) };
  }, {start,id});
  return { id,label, ...segment, driveFrames:distribution(segment.frames.filter(([t]) => t < segment.arrival).map(f => f[1])), revealFrames:distribution(segment.frames.filter(([t]) => t >= segment.arrival).map(f => f[1])) };
}
async function boards(trace = false) {
  const {context,page,cdp,errors} = await create();
  const runs = [];
  try {
    if (trace) await cdp.send("Tracing.start",{ categories:"devtools.timeline,blink.user_timing,v8.execute,loading", transferMode:"ReturnAsStream" });
    await page.goto(url, { waitUntil:"commit" });
    await ready(page);
    await page.locator("[data-hero-cta]").click();
    await page.mouse.click(10, viewport.height*.8); // release keyboard focus from the CTA
    for (const id of ids) {
      const entry = await travel(page,id,"wheel","first");
      await page.waitForTimeout(650);
      entry.geometry = await geometry(page,id);
      runs.push(entry);
      if (!trace) await snap(page,"board-"+id);
      save("boards.json",{env,errors,runs});
      console.log(id, "reveal", Math.round(entry.end-entry.arrival), "p95",entry.revealFrames.p95, "cells",entry.geometry.cells);
      if (trace && runs.length === 2) break;
    }
    if (!trace) {
      await page.mouse.wheel(0,240);
      await wait(page,() => window.__journey.getSnapshot().finale);
      await page.waitForTimeout(3200);
      await snap(page,"ending");
      await page.mouse.click(10,viewport.height*.8);
      for (const id of [...ids].reverse()) runs.push(await travel(page,id,"reverse","reverse"));
      for (const id of [...ids.slice(1),ids[0]]) runs.push(await travel(page,id,"direct","direct"));
      save("boards.json",{env,errors,runs,raw:await get(page)});
    }
  } finally {
    if (trace) {
      const done = new Promise(resolve => cdp.once("Tracing.tracingComplete",resolve));
      await cdp.send("Tracing.end");
      const {stream} = await done, parts = [];
      for (;;) {
        const {data,base64Encoded,eof} = await cdp.send("IO.read",{handle:stream});
        parts.push(Buffer.from(data,base64Encoded?"base64":"utf8")); if (eof) break;
      }
      await cdp.send("IO.close",{handle:stream});
      writeFileSync(join(dir,"chrome-trace.json.gz"),gzipSync(Buffer.concat(parts)));
    }
    await context.close();
  }
}
// Use the actual prepared meshes and camera. Test the eight corners of each mesh's local box.
// This slightly overestimates the visible silhouette, including at oblique angles.
function heroGeometry() {
  const rect = el => { const r=el.getBoundingClientRect(); return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}; };
  const text = document.querySelector(".hero-text"), camera=window.__three?.camera, vehicle=window.__vehicle;
  if (!text || !camera || !vehicle) return null;
  let roof=Infinity, floor=-Infinity;
  const pt=camera.position.clone();
  vehicle.root.traverse(o => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b=o.geometry.boundingBox;
    for (const x of [b.min.x,b.max.x]) for (const y of [b.min.y,b.max.y]) for (const z of [b.min.z,b.max.z]) {
      pt.set(x,y,z).applyMatrix4(o.matrixWorld).project(camera);
      const sy=(1-pt.y)*innerHeight/2; roof=Math.min(roof,sy); floor=Math.max(floor,sy);
    }
  });
  const bounds=rect(text);
  return { t:performance.now(), w:innerWidth,h:innerHeight,roof,floor,gap:roof-bounds.bottom, text:bounds,
    logo:rect(document.querySelector("header img")), title:rect(text.querySelector("h1")), sub:rect(text.querySelector("p")), cta:rect(document.querySelector("[data-hero-cta]")),
    camera:camera.position.toArray(),overflow:document.documentElement.scrollWidth>innerWidth };
}
async function hero() {
  const {context,page,errors}=await create(), samples=[], sizes=[];
  try {
    await page.goto(url,{waitUntil:"commit"});
    await page.locator(".hero-text").waitFor({state:"attached"});
    await snap(page,"intro-stationary");
    await page.waitForTimeout(350); await snap(page,"intro-reveal");
    await ready(page); await snap(page,"rotation-start");
    await page.waitForTimeout(900); await snap(page,"hero");
    // Accumulate actual orbit travel from the observed camera, including the damped handoff.
    // The vehicle root and camera share world axes with the route. Find the car's placement group.
    let last,travelled=0,nextShot=Math.PI/2;
    const start=Date.now();
    while (Date.now()-start < 220000 && travelled < Math.PI*2) {
      const row=await page.evaluate(heroGeometry);
      const a=await page.evaluate(() => {
        const root=window.__vehicle.root; let car=root;
        while (car.parent && !car.parent.isScene) car=car.parent;
        const pos=window.__three.camera.position;
        return Math.atan2(pos.x-car.position.x,pos.z-car.position.z);
      });
      if (last != null) travelled+=Math.atan2(Math.sin(a-last),Math.cos(a-last));
      last=a; samples.push({...row,travelled});
      if (travelled>=nextShot) { await snap(page,"orbit-"+Math.round(nextShot*180/Math.PI)); nextShot+=Math.PI/2; }
      await page.waitForTimeout(550);
    }
    for (const [w,h] of (mobile ? [[320,568],[360,640],[375,667],[390,750],[390,844],[414,896],[430,932],[844,390],[667,375],[568,320],[768,1024],[820,1180]] : [[1024,600],[1280,720],[1366,768],[1440,900],[1920,912]])) {
      await page.setViewportSize({width:w,height:h}); await page.waitForTimeout(700);
      const row=await page.evaluate(heroGeometry);
      row.fullOrbitGap=await page.evaluate(() => {
        const camera=window.__three.camera.clone(), vehicle=window.__vehicle.root;
        let car=vehicle; while(car.parent && !car.parent.isScene) car=car.parent;
        const portrait=innerWidth/innerHeight<.9, short=!portrait && innerHeight<520;
        const radius=portrait?10.5:short?11.5:7.8, alt=portrait?2.6:short?2.4:1.7;
        const look=car.position.clone(); look.y+=short?2.9:.75;
        const corners=[];
        vehicle.traverse(o=>{ if (!o.isMesh) return; const b=o.geometry.boundingBox;
          for (const x of [b.min.x,b.max.x]) for(const y of [b.min.y,b.max.y]) for(const z of [b.min.z,b.max.z])
            corners.push(car.position.clone().set(x,y,z).applyMatrix4(o.matrixWorld));
        });
        let roof=Infinity; const pt=look.clone();
        for(let i=0;i<360;i++) {
          const a=i*Math.PI/180; camera.position.copy(car.position);
          camera.position.x+=Math.sin(a)*radius; camera.position.z+=Math.cos(a)*radius; camera.position.y+=alt;
          camera.lookAt(look); camera.updateMatrixWorld();
          for(const p of corners) roof=Math.min(roof,(1-pt.copy(p).project(camera).y)*innerHeight/2);
        }
        return roof-document.querySelector(".hero-text").getBoundingClientRect().bottom;
      });
      sizes.push(row);
      await snap(page,`size-${w}x${h}`);
    }
    save("hero.json",{env,errors,samples,sizes,travelled});
    console.log("orbit",travelled.toFixed(2),"min measured gap",Math.min(...samples.map(s=>s.gap)),"sizes",sizes.map(s=>[s.w,s.h,Math.round(s.gap)]));
  } finally { await context.close(); }
}
async function regression() {
  const checks = [];
  async function test(name, run) {
    const session = await create();
    session.page.setDefaultTimeout(18000);
    try { const evidence = await run(session); checks.push({ name, result:"pass", evidence, errors:session.errors }); }
    catch (e) { checks.push({ name, result:"fail", reason:String(e).slice(0,800),errors:session.errors }); process.exitCode = 1; }
    finally { await session.context.close(); save("checks.json",{env,engine,checks}); console.log(name,checks.at(-1).result); }
  }
  const standard = async page => {
    await page.waitForSelector("html.standard-view");
    return page.evaluate(() => ({ ids:[...document.querySelectorAll("section[id]")].map(el=>el.id), stores:[...new Set([...document.links].map(a=>a.href).filter(u=>/apps\.apple|play\.google/.test(u)))], models:performance.getEntriesByType("resource").filter(e=>/\.glb/.test(e.name)).length }));
  };
  await test("standard entry",async ({page}) => { await page.goto(new URL("?view=standard",base).href); const v=await standard(page); if (!ids.every(id=>v.ids.includes(id)) || v.stores.length!==2 || v.models) throw Error(JSON.stringify(v)); return v; });
  await test("reduced motion, header, logo and viewport",async ({page}) => {
    await page.emulateMedia({reducedMotion:"reduce"}); await page.goto(url);
    await wait(page,()=>window.audit.times.scene || document.documentElement.classList.contains("standard-view"));
    if (await page.locator("html.standard-view").count()) return { outcome:"standard fallback",content:await standard(page) };
    const holds=[];
    for (const [label,id] of [["Plan","planner"],["Split","split"],["Connect","photos"]]) {
      if (mobile) {
        await page.getByRole("button",{name:"Open menu"}).tap();
        if (engine==="chromium") await page.mouse.wheel(0,180);
      }
      await page.getByRole("link",{name:label,exact:true}).click(); await atHold(page,id);
      holds.push(id);
    }
    await page.setViewportSize({width:844,height:390});
    await page.getByRole("link",{name:/return to the hero/}).click(); await wait(page,()=>!window.__journey.getSnapshot().started && window.__journey.getSnapshot().heroIntroDone);
    if (mobile && engine==="chromium") {
      const c = await page.context().newCDPSession(page);
      await page.locator("[data-hero-cta]").tap();
      await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:415,y:295}]});
      await c.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:415,y:200}]});
      await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]}); await atHold(page,"meet");
    }
    return { holds, heroReturned:true, touch:mobile && engine==="chromium" };
  });
  {
    await test("normal entry and seven readable features",async({page})=>{
      await page.goto(url);
      await wait(page,()=>window.audit.times.scene || document.documentElement.classList.contains("standard-view"));
      if (await page.locator("html.standard-view").count()) {
        const content=await standard(page);
        if (!ids.every(id=>content.ids.includes(id)) || content.stores.length!==2 || content.models) throw Error("Incomplete native entry");
        await snap(page,"hero");
        const widths={};
        for (const id of ids) {
          const section=page.locator("section#"+id);
          await section.scrollIntoViewIfNeeded();
          widths[id]=(await section.locator(".bg-blue").first().boundingBox())?.width;
          if (!(widths[id]>viewport.width*0.4)) throw Error("Unreadable native product "+id);
          await snap(page,"board-"+id);
        }
        return {outcome:"standard fallback",content,widths};
      }
      await ready(page); await page.waitForTimeout(450); await snap(page,"hero");
      await page.locator("[data-hero-cta]").click();
      await page.evaluate(()=>window.__journey.navigateToFeature("split"));
      await page.waitForTimeout(150);
      const holds=[];
      for(const id of ids) {
        await page.evaluate(id=>window.__journey.navigateToFeature(id),id); await atHold(page,id);
        await page.waitForTimeout(450);
        const g=await geometry(page,id);
        if (!g.board || g.board.width<viewport.width*(mobile?0.78:0.40) || g.board.height<100 || !g.copy || g.overflow || !g.imagesReady) throw Error("Incomplete hold "+id+" "+JSON.stringify(g.board));
        holds.push(id); await snap(page,"board-"+id);
      }
      return {holds};
    });
    if (engine!=="chromium" || task==="smoke") return;
  }
  await test("no WebGL",async({page})=> {
    await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes("webgl")?null:get.call(this,type,...args);};});
    await page.goto(url); return standard(page);
  });
  await test("vehicle request fails",async({page})=>{await page.route("**/*.glb",r=>r.abort()); await page.goto(url); return standard(page);});
  await test("constrained network",async({page,cdp})=>{
    await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:150,downloadThroughput:9e6/8,uploadThroughput:1.5e6/8});
    await cdp.send("Emulation.setCPUThrottlingRate",{rate:4}); await page.goto(url,{waitUntil:"commit"}); await ready(page); return loadStats(await get(page));
  });
  await test("freeze/resume and two context losses",async({page,cdp})=>{
    await page.goto(url); await ready(page);
    const before=await page.evaluate(()=>window.__three.camera.position.toArray());
    await cdp.send("Page.setWebLifecycleState",{state:"frozen"}); await new Promise(r=>setTimeout(r,900)); await cdp.send("Page.setWebLifecycleState",{state:"active"});
    const after=await page.evaluate(()=>window.__three.camera.position.toArray());
    await page.evaluate(()=>window.__three.gl.forceContextLoss()); await page.getByText(/Graphics paused/).waitFor();
    await page.waitForTimeout(300); await page.evaluate(()=>window.__three.gl.forceContextRestore()); await page.getByText(/Graphics paused/).waitFor({state:"hidden"});
    await page.waitForTimeout(600); await page.evaluate(()=>window.__three.gl.forceContextLoss());
    return {before,after,restoredOnce:true, fallback:await standard(page)};
  });
}
async function cycles() {
  const {context,page,cdp,errors}=await create(), results=[];
  try {
    await page.goto(url); await ready(page);
    for (let i=1;i<=3;i++) {
      await page.locator("[data-hero-cta]").click(); await page.mouse.click(8,viewport.height*0.7);
      const stops=[];
      for (const id of ids) { await travel(page,id,"wheel","replay"); stops.push(id); }
      await page.mouse.wheel(0,240); await wait(page,()=>window.__journey.getSnapshot().finale);
      await page.getByRole("button",{name:"Replay the Journey"}).click();
      await wait(page,i=>window.__journey.getSnapshot().epoch===i && window.__journey.getSnapshot().heroIntroDone,i);
      await page.waitForTimeout(800); await cdp.send("HeapProfiler.collectGarbage");
      const memory=await cdp.send("Memory.getDOMCounters"), metrics=await cdp.send("Performance.getMetrics");
      results.push({i,stops,memory,heap:metrics.metrics.find(m=>m.name==="JSHeapUsedSize").value,renderer:await page.evaluate(()=>window.__perf)});
      save("replays.json",{env,errors,results}); console.log("replay",i,memory);
    }
  } finally { await context.close(); }
}
try {
  if (task === "loads" || task === "pair") await loads();
  else if (task === "hero") await hero();
  else if (task === "regression" || task === "smoke") await regression();
  else if (task === "cycles") await cycles();
  else if (task === "posters") {
    for (const [name,width,height,device] of [["wide",2320,800,"desktop"],["short",1160,380,"mobile"],["tablet",824,928,"mobile"]]) {
      const {page,cdp,context}=await create(); await page.setViewportSize({width,height});
      await page.goto(new URL("?debug&capture=hero&device="+device,base).href); await wait(page,()=>window.audit.times.scene);
      await page.waitForTimeout(400);
      const {data}=await cdp.send("Page.captureScreenshot",{format:"webp",quality:81});
      writeFileSync(join(dir,"preview-"+name+".webp"),Buffer.from(data,"base64")); await context.close();
    }
  }
  else if (task === "boards" || task === "trace") await boards(task === "trace");
  else if (task === "live") {
    const {page,context,errors} = await create();
    await page.goto(url); await ready(page); await page.waitForTimeout(500);
    await snap(page,"hero"); save("live.json",{env,errors,raw:await get(page)}); await context.close();
  } else throw Error("Unknown task " + task);
} finally { await browser.close(); }
