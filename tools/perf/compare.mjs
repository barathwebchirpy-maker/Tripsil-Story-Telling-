// Regenerate the tables from the saved Chrome measurements (no browser, no analytics).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
const root=process.argv[2] || "docs/hero-performance";
const read=(...p)=>JSON.parse(readFileSync(join(root,...p),"utf8"));
const md=["# Measured production results",""];
const line=s=>md.push(s);
const q=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.max(0,Math.ceil(p*xs.length)-1)];
const fmt=v=>Number.isFinite(v)?String(Math.round(v*10)/10):"unobserved";
const med=xs=>q(xs,.5);
const range=xs=>xs.length?fmt(med(xs))+" ["+fmt(Math.min(...xs))+"–"+fmt(Math.max(...xs))+"]":"unobserved";
function table(headers) { line("| "+headers.join(" | ")+" |"); line("|"+headers.map(()=>"---").join("|")+"|"); }
function row(...a) { line("| "+a.join(" | ")+" |"); }
line("## Final production Lighthouse check"); line("");
line("Lighthouse 12.8.2 ran one fresh Chrome navigation per build and profile against the ordinary homepage on loopback, using the provided CPU/network speed. These single runs use Lighthouse's Total Blocking Time window. The three-pair experiment below separately reports blocking between first contentful paint and scene readiness."); line("");
table(["Profile", "Metric", "Baseline", "Final", "Change"]);
for (const profile of ["desktop","mobile"]) {
  const reports = ["before","after"].map(stage => read(stage,profile,"lighthouse.json"));
  for (const [key,label] of [["first-contentful-paint","FCP ms"],["largest-contentful-paint","LCP ms"],["total-blocking-time","TBT ms"],["cumulative-layout-shift","CLS"]]) {
    const [before,after] = reports.map(report => report.audits[key].numericValue);
    row(profile,label,fmt(before),fmt(after),fmt(after-before));
  }
}
line(""); line("Raw Lighthouse output for desktop [before](before/desktop/lighthouse.json) and [after](after/desktop/lighthouse.json), and mobile [before](before/mobile/lighthouse.json) and [after](after/mobile/lighthouse.json)."); line("");
line("## Independent fresh-browser comparison"); line("");
line("Every cold run below launches a new Chrome process and a clean browser context. A second navigation measures the warm HTTP cache in that same process. The original and refined production builds were served side by side from the same machine. Three pairs per build and device profile were run in alternating build order. The first table is the most representative of starting a new browser. The longer tables below also retain the original shared-process experiment."); line("");
table(["Profile / cache","Metric","Before median [min–max]","After median [min–max]","Δ median"]);
for (const profile of ["desktop","mobile"]) for (const cache of ["cold","warm"]) {
  const data=["before","after"].map(stage=>read("fresh",stage,profile,"loads.json").runs.filter(r=>r.cache===cache));
  for (const [metric,fn] of [["FCP ms",x=>x.fcp],["LCP ms",x=>x.lcp],["Scene-ready ms",x=>x.scene],["CTA enabled ms",x=>x.cta],["Blocking ms",x=>x.blocking],["RAF p95 ms",x=>x.idle.p95],["Initial transfer KiB",x=>x.resourceBytesAtScene/1024]]) {
    const [a,b]=data.map(d=>d.map(fn).filter(Number.isFinite)); row(profile+" / "+cache,metric,range(a),range(b),fmt(med(b)-med(a)));
  }
}
line("");
for(const profile of ["desktop","mobile"]) {
  line("## "+(profile==="desktop"?"Desktop":"Android Chrome emulation")); line("");
  const files=["before","after"].map(stage=>read(stage,profile,"loads.json"));
  line("Chrome "+files[1].env.browser+", "+files[1].env.viewport.width+" × "+files[1].env.viewport.height+" CSS px, device DPR "+files[1].env.dpr+". Three new browser contexts, each followed by a repeat navigation with the HTTP cache enabled. Production server on loopback, automatic quality, no artificial network or CPU throttling in these tables. Cold refers to the browser context HTTP cache. Driver, OS and browser-process caches were shared. A repeat navigation can include teardown of the previous GPU context."); line("");
  for(const cache of ["cold","warm"]) {
    line("### "+cache+" cache"); line("");
    table(["Metric","Before median [min–max]","After median [min–max]","Δ median"]);
    const metrics=[["FCP (ms)",r=>r.fcp],["Last observed lab LCP (ms)",r=>r.lcp],["Lab CLS",r=>r.cls],
      ["Scene and vehicle ready (ms)",r=>r.scene],["Enabled CTA observed (ms)",r=>r.cta],["Intro complete (ms)",r=>r.intro],
      ["First three consecutive ≤34 ms frames after scene and CTA (ms)",r=>r.smooth],["Long-task excess, FCP to scene (ms)",r=>r.blocking],
      ["Main-thread tasks >50 ms, FCP to scene",r=>r.longTasks],["Transferred resources completed by scene-ready (KiB)",r=>r.resourceBytesAtScene/1024],
      ["Steady hero RAF p95 (ms)",r=>r.idle.p95],["Steady hero RAF p99 (ms)",r=>r.idle.p99],["Steady hero intervals >50 ms",r=>r.idle.over50]];
    for(const [label,metric] of metrics) {
      const [a,b]=files.map(f=>f.runs.filter(r=>r.cache===cache).map(metric).filter(Number.isFinite));
      row(label,range(a),range(b),fmt(med(b)-med(a)));
    }
    line("");
  }
  const [before,after]=["before","after"].map(stage=>read(stage,profile,"boards.json"));
  line("### Seven first arrivals");line("");
  line("Times are measured from the controller entering reveal. Pixel is the start of the blue pixel sequence, hold is its completed product composition. Drive includes exit from the previous stop. Values are milliseconds, with before → after.");line("");
  table(["Board","Arrival → pixel","Arrival → hold","Drive p95","Reveal p95","Reveal p99","Reveal frames >50 ms"]);
  const pair=(a,b)=>fmt(a)+" → "+fmt(b);
  for(const b of after.runs.filter(r=>r.label==="first")) {
    const a=before.runs.find(r=>r.id===b.id&&r.label==="first");
    row(b.id,pair(a.pixel-a.arrival,b.pixel-b.arrival),pair(a.end-a.arrival,b.end-b.arrival),pair(a.driveFrames.p95,b.driveFrames.p95),
      pair(a.revealFrames.p95,b.revealFrames.p95),pair(a.revealFrames.p99,b.revealFrames.p99),pair(a.revealFrames.over50,b.revealFrames.over50));
  }
  line("");line("All first, reverse and direct samples with event times, long tasks, frame intervals, geometry and computed gradients are in the [baseline](before/"+profile+"/boards.json) and [final capture](after/"+profile+"/boards.json).");line("");
  const [h0,h1]=["before","after"].map(stage=>read(stage,profile,"hero.json"));
  line("### Hero clearance");line("");
  line("Live orbit travel was "+fmt(h1.travelled*180/Math.PI)+"°. The minimum observed gap over that orbit was "+pair(Math.min(...h0.samples.map(s=>s.gap)),Math.min(...h1.samples.map(s=>s.gap)))+" CSS px. Resize samples below include the measured live gap and a separate final projection through 360 directions using each mesh’s box.");line("");
  table(["Size","Before live gap","After live gap","Final 360-direction minimum","Horizontal overflow"]);
  for(const s of h1.sizes) row(s.w+" × "+s.h,fmt(h0.sizes.find(x=>x.w===s.w&&x.h===s.h)?.gap),fmt(s.gap),fmt(s.fullOrbitGap),s.overflow?"yes":"no");
  line("");
}
line("## Chrome trace");line("");
line("Separate traced desktop navigations through the first two stops. Sums are recorded CPU-event durations for these runs. Nested events can overlap. These values do not measure GPU execution time.");line("");
table(["Event","Before count / total ms","After count / total ms"]);
const traces=["before","after"].map(stage=>JSON.parse(gunzipSync(readFileSync(join(root,stage,"trace/chrome-trace.json.gz")))).traceEvents);
for(const name of ["EvaluateScript","v8.compile","Layout","UpdateLayoutTree","Paint","PrePaint"]) row(name,...traces.map(trace=>{const events=trace.filter(e=>e.name===name && e.ph==="X");return events.length+" / "+fmt(events.reduce((a,e)=>a+(e.dur||0),0)/1000);}));
line("");line("The raw per-load JSON includes the network waterfall, encoded and decoded response sizes, renderer program/texture/geometry counts, draw calls and triangles. The final captures also estimate CPU attribute-buffer bytes and uncompressed RGBA8 texture base levels. Actual per-pass GPU time, driver VRAM usage and field INP were unavailable. Long-task excess is a lab interval metric, not Lighthouse TBT or field INP.");
writeFileSync(join(root,"MEASUREMENTS.md"),md.join("\n")+"\n");
