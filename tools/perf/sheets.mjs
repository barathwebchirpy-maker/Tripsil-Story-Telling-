// Assemble real production screenshots for side-by-side inspection; originals stay unscaled.
import sharp from "sharp";
import { existsSync } from "node:fs";
import { join } from "node:path";
const base = process.argv[2] || "docs/hero-performance";
const boards = ["meet","planner","organize","split","photos","chat","everyday"].map(n=>"board-"+n);
for (const [label,names] of [["boards",boards],["hero",["intro-stationary","intro-reveal","rotation-start","hero","orbit-90","orbit-180","orbit-270","orbit-360"]]]) {
  for (const p of ["desktop","mobile"]) {
    const w = p==="desktop"?450:141, h=p==="desktop"?214:305, cols=4, rows=Math.ceil(names.length/cols);
    const layers=[];
    for (const [stage,dir] of ["before","after"].entries()) {
      for (const [i,name] of names.entries()) {
        const path=join(base,dir,p,name+".jpg");
        if (!existsSync(path)) continue;
        layers.push({input:await sharp(path).resize(w,h,{fit:"inside"}).toBuffer(),left:(i%cols)*(w+3),top:(stage*rows+Math.floor(i/cols))*(h+3)});
      }
    }
    if (layers.length===names.length*2) await sharp({create:{width:cols*(w+3),height:rows*2*(h+3),channels:3,background:"#262626"}})
      .composite(layers).jpeg({quality:88}).toFile(join(base,p+"-"+label+".jpg"));
  }
}
