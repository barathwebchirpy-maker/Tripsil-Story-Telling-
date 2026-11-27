/**
 * Vehicle inspection report (Blender-free): node tree, likely wheel/caliper/glass/light parts,
 * materials and their maps, triangle counts and texture resolutions.
 * usage: node tools/inspect-vehicle.mjs <model.gltf|model.glb>
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

const file = process.argv[2];
if (!file) throw new Error("usage: node tools/inspect-vehicle.mjs <model>");
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(file);
const root = doc.getRoot();
const tris = (m) => m.listPrimitives().reduce((s, p) => s + ((p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3), 0);
let total = 0;
const tag = (n) => /wheel|tire|tyre|rim/i.test(n) ? "WHEEL" : /brake|caliper|disc/i.test(n) ? "BRAKE" : /glass|window|windshield/i.test(n) ? "GLASS" : /light|lamp/i.test(n) ? "LIGHT" : /lod/i.test(n) ? "LOD" : "";
const walk = (node, d) => {
  const mesh = node.getMesh();
  const t = mesh ? tris(mesh) : 0;
  total += t;
  const mats = mesh ? [...new Set(mesh.listPrimitives().map((p) => p.getMaterial()?.getName()))].join(",") : "";
  const tr = node.getTranslation().map((v) => +v.toFixed(3));
  if (d < 6) console.log(`${"  ".repeat(d)}${node.getName() || "(unnamed)"} ${tag(node.getName())} T=${JSON.stringify(tr)}${mesh ? ` tris=${t} mats=${mats}` : ""}`);
  node.listChildren().forEach((c) => walk(c, d + 1));
};
root.listScenes().forEach((s) => s.listChildren().forEach((n) => walk(n, 0)));
console.log("\nTOTAL triangles:", Math.round(total));
console.log("\nMATERIALS:");
for (const m of root.listMaterials()) {
  const maps = ["BaseColor", "MetallicRoughness", "Normal", "Emissive", "Occlusion"].filter((k) => m[`get${k}Texture`]?.());
  console.log(` ${m.getName()} | alpha=${m.getAlphaMode()} | metal=${m.getMetallicFactor()} rough=${m.getRoughnessFactor()} | emissive=${m.getEmissiveFactor()} | maps=${maps.join(",")}`);
}
console.log("\nTEXTURES:");
for (const t of root.listTextures()) {
  const s = t.getSize();
  console.log(` ${t.getName() || t.getURI()} ${s ? s.join("x") : "?"} ${t.getMimeType()} ${(t.getImage()?.byteLength / 1e6).toFixed(2)} MB`);
}
