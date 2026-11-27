/**
 * Vehicle GLB optimiser for the web (reproducible).
 *
 * usage: node tools/optimize-vehicle.mjs <in.glb> <out.glb> [textureDir] [stripEmissiveTextureIndex]
 *
 *  - textureDir (optional): replacement images named NN.webp by image index (e.g. logo-free textures).
 *    Replaced images are stored as WebP (EXT_texture_webp; three.js GLTFLoader supports it).
 *  - stripEmissiveTextureIndex (optional): image index that must not be used as an emissive map
 *    (CarConcept reuses its logo plate as emissive on rims/calipers/trim — stripped so nothing glows/brands).
 *  - Removes KHR_materials_variants and iridescence (unused alternate paints), prunes and dedups.
 *  - Simplifies only small/hidden parts (wipers, interior, brake pads) — body panels are never simplified.
 *  - Welds + quantizes + Meshopt-compresses geometry (decoded locally by three.js / drei).
 */
import { readFileSync, existsSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { dedup, prune, weld, meshopt, simplifyPrimitive } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const [input, output, texDir, stripEmissive] = process.argv.slice(2);
if (!input || !output) throw new Error("usage: node tools/optimize-vehicle.mjs <in.glb> <out.glb> [textureDir]");

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(input);
const root = doc.getRoot();

// 1. Drop alternate paint variants + iridescence (we apply our own brand paint).
for (const ext of root.listExtensionsUsed()) {
  if (ext.extensionName === "KHR_materials_variants" || ext.extensionName === "KHR_materials_iridescence") ext.dispose();
}

// 2. Replacement textures (by original image index).
if (texDir) {
  doc.createExtension(EXTTextureWebP).setRequired(true);
  root.listTextures().forEach((t, i) => {
    const f = `${texDir}/${String(i).padStart(2, "0")}.webp`;
    if (existsSync(f)) {
      t.setImage(new Uint8Array(readFileSync(f))).setMimeType("image/webp");
      t.setURI(`tex${i}.webp`);
    }
  });
}

// 2b. Strip a texture from emissive slots (e.g. a logo plate reused as emissive on rims/calipers).
if (stripEmissive !== undefined) {
  const target = root.listTextures()[Number(stripEmissive)];
  for (const m of root.listMaterials()) {
    if (target && m.getEmissiveTexture() === target) {
      m.setEmissiveTexture(null);
      m.setEmissiveFactor([0, 0, 0]);
      console.log("stripped emissive plate from", m.getName());
    }
  }
}

// 3. Simplify only parts that are small on screen (wipers, interior, brake pads).
const SIMPLIFY = /Wipers|Interior|BrakePad|Pedal|Steering|Seats/i;
let before = 0;
let after = 0;
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  for (const prim of mesh.listPrimitives()) {
    const n = (prim.getIndices()?.getCount() ?? 0) / 3;
    before += n;
    if (SIMPLIFY.test(node.getName()) && n > 600) {
      simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0.45, error: 0.002, lockBorder: true });
    }
    after += (prim.getIndices()?.getCount() ?? 0) / 3;
  }
}

await doc.transform(dedup(), weld(), prune(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(output, doc);
console.log(JSON.stringify({ trianglesBefore: Math.round(before), trianglesAfter: Math.round(after) }));
