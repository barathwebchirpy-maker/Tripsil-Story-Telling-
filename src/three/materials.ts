import {
  Color,
  DoubleSide,
  MeshDepthMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  RepeatWrapping,
  SRGBColorSpace,
  ShaderChunk,
  TextureLoader,
  Vector2,
  type Texture,
} from "three";
import { BRAND, ENVIRONMENTS } from "@/journey/config";
import { ASSETS, type PbrSet } from "@/assets";
import { asphaltSet, foliageTexture, groundSet } from "./textures";
import { MOBILE } from "./device";

/**
 * Shared materials. Environment-dependent colours (terrain, foliage, lamps)
 * are updated every frame by <Atmosphere />.
 * Client-only module (imported only from the dynamically loaded scene).
 */

/* ---------- Textures: production PBR sets from ASSETS when provided, else procedural ---------- */

function loadPbr(set: PbrSet, repeat: number, anisotropy = 8) {
  const loader = new TextureLoader();
  const load = (url: string, color: boolean) => {
    const t = loader.load(url);
    if (color) t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = anisotropy;
    return t;
  };
  const arm = set.roughness ? load(set.roughness, false) : undefined;
  return { map: load(MOBILE && set.colorLite ? set.colorLite : set.color, true), normalMap: load(set.normal, false), roughnessMap: arm, aoMap: arm };
}

/** Road ribbons map v = distance / ribbon width, u = 0..1 across: one repeat = width / tile metres on both axes. */
const ROAD_W = 8;
const SHOULDER_W = 8 + 3.6;
const asphalt = ASSETS.asphalt ? loadPbr(ASSETS.asphalt, ROAD_W / ASSETS.asphalt.tileMeters, 16) : asphaltSet();
const shoulder = ASSETS.shoulder ? loadPbr(ASSETS.shoulder, SHOULDER_W / ASSETS.shoulder.tileMeters, 16) : null;
const ground = ASSETS.terrain ? loadPbr(ASSETS.terrain, 1) : groundSet();
/** Terrain spans 2600 m; repeat the detail texture at its real-world tile size. */
export const TERRAIN_REPEAT = ASSETS.terrain ? 2600 / ASSETS.terrain.tileMeters : 290;
ground.map.repeat.set(TERRAIN_REPEAT, TERRAIN_REPEAT);
ground.normalMap.repeat.set(TERRAIN_REPEAT, TERRAIN_REPEAT);

/**
 * Anti-tiling for photographic tiles (R02). A low-frequency macro term varies brightness and
 * roughness over tens of metres (free: evaluated per vertex). With `dual`, a second rotated +
 * rescaled colour sample is blended in by world-space noise so the tile never repeats visibly.
 * Measured on Intel UHD (low tier): normal-map dual sampling and branching cost ~2–4 ms, so
 * normals are sampled once and the large terrain uses the macro term only.
 */
function antiTile(material: MeshStandardMaterial, opts: { blendScale: number; macro: number; macroRough: number; dual: boolean; key: string }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uAtBlendScale = { value: opts.blendScale };
    shader.uniforms.uAtMacro = { value: opts.macro };
    shader.uniforms.uAtMacroRough = { value: opts.macroRough };
    // Blend weight and macro variation change over metres, so they are evaluated per VERTEX and
    // interpolated (road ribbons: 0.5 m segments; terrain: 14 m grid) — near-zero per-pixel cost.
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform float uAtBlendScale;
        varying float vAtW;
        varying float vAtM;
        float atHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float atNoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(atHash(i), atHash(i + vec2(1.0, 0.0)), f.x), mix(atHash(i + vec2(0.0, 1.0)), atHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        vec2 atXZ = (modelMatrix * vec4(position, 1.0)).xz;
        vAtW = smoothstep(0.3, 0.7, atNoise(atXZ * uAtBlendScale));
        vAtM = atNoise(atXZ * 0.018) * 0.6 + atNoise(atXZ * 0.09 + 7.3) * 0.4;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform float uAtMacro;
        uniform float uAtMacroRough;
        varying float vAtW;
        varying float vAtM;
        vec2 atUvB(vec2 uv) { return mat2(0.8, -0.6, 0.6, 0.8) * uv * 0.61 + vec2(0.37, 0.11); }
        // Branch-free (texture fetches inside divergent branches were measurably slower).
        vec4 atSample(sampler2D t, vec2 uv) { return mix(texture2D(t, uv), texture2D(t, atUvB(uv)), vAtW); }`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `#ifdef USE_MAP
          vec4 sampledDiffuseColor = ${opts.dual ? "atSample(map, vMapUv)" : "texture2D(map, vMapUv)"};
          sampledDiffuseColor.rgb *= mix(1.0 - uAtMacro, 1.0 + uAtMacro, vAtM);
          diffuseColor *= sampledDiffuseColor;
        #endif`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (vAtM - 0.5) * uAtMacroRough, 0.04, 1.0);`,
      );
  };
  material.customProgramCacheKey = () => opts.key;
}

export const leafTexture = foliageTexture("leaves");
export const needleTexture = foliageTexture("needles");
export const grassTexture = foliageTexture("grass");

/* ---------- Ground ---------- */

export const terrainMaterial = new MeshStandardMaterial({
  color: ENVIRONMENTS.highway.ground,
  map: ground.map,
  normalMap: ground.normalMap,
  normalScale: new Vector2(0.8, 0.8),
  roughness: 1,
  vertexColors: true,
});
if (ASSETS.terrain) antiTile(terrainMaterial, { blendScale: 0.09, macro: 0.16, macroRough: 0, dual: false, key: "terrain-at" });

export const asphaltMaterial = new MeshStandardMaterial({
  // Asphalt 04 is a light, weathered surface; the tint brings it to a mid-dark highway grey.
  color: ASSETS.asphalt ? "#62656b" : "#4a4d53",
  map: asphalt.map,
  roughnessMap: asphalt.roughnessMap,
  normalMap: asphalt.normalMap,
  normalScale: new Vector2(0.9, 0.9),
  roughness: ASSETS.asphalt ? 1 : 0.95,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
if (ASSETS.asphalt) antiTile(asphaltMaterial, { blendScale: 0.11, macro: 0.09, macroRough: 0.14, dual: true, key: "asphalt-at" });

export const shoulderMaterial = new MeshStandardMaterial({
  color: shoulder ? "#c4c1b9" : "#86827a",
  map: shoulder?.map ?? asphalt.map,
  normalMap: shoulder?.normalMap ?? asphalt.normalMap,
  roughnessMap: shoulder?.roughnessMap,
  roughness: 1,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
});
if (shoulder) antiTile(shoulderMaterial, { blendScale: 0.17, macro: 0.12, macroRough: 0.1, dual: true, key: "shoulder-at" });

/** Road paint: slightly warm white, semi-matte, picking up the asphalt grain through its normal map. */
export const lineMaterial = new MeshStandardMaterial({
  color: "#dedbd2",
  roughness: 0.62,
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -4,
});
export const guardrailMaterial = new MeshStandardMaterial({ color: "#aeb3b9", metalness: 0.85, roughness: 0.38, side: DoubleSide });

/* ---------- Vegetation & rock (instance colours add per-plant variation) ---------- */

/** Alpha-cut foliage card material + matching depth material so shadows follow the leaf shapes. */
export function cardMaterial(map: Texture, color: string, alphaTest = 0.38) {
  const material = new MeshStandardMaterial({ color, map, alphaTest, side: DoubleSide, roughness: 0.85 });
  // Cards carry authored crown/ground normals; don't flip them on back faces
  // (three.js does for DoubleSide), otherwise half the cards render unlit black.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      ShaderChunk.normal_fragment_begin.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;"),
    );
  };
  material.customProgramCacheKey = () => "foliage-card";
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest });
  return { material, depth };
}
const leaf = cardMaterial(leafTexture, "#ffffff");
const needle = cardMaterial(needleTexture, "#ffffff");
const grass = cardMaterial(grassTexture, "#ffffff");
export const leafMaterial = leaf.material;
export const leafDepthMaterial = leaf.depth;
export const needleMaterial = needle.material;
export const needleDepthMaterial = needle.depth;
export const grassMaterial = grass.material;
export const grassDepthMaterial = grass.depth;

/** Solid foliage (far LODs, café planters) shares the leaf tint. */
export const foliageMaterial = new MeshStandardMaterial({ color: ENVIRONMENTS.highway.foliage, roughness: 0.92 });
export const coniferMaterial = new MeshStandardMaterial({ color: "#3a4834", roughness: 0.95 });
export const barkMaterial = new MeshStandardMaterial({ color: "#5b4c40", roughness: 1 });
export const rockMaterial = new MeshStandardMaterial({ color: "#8d8a83", roughness: 0.95 });

/* ---------- Car ---------- */

export const carPaint = new MeshPhysicalMaterial({
  color: BRAND.blue,
  metalness: 0.55,
  roughness: 0.3,
  clearcoat: 1,
  clearcoatRoughness: 0.04,
  envMapIntensity: 1.25,
});
/** Automotive glass: dark tinted, no metalness, sharp reflections from the HDRI (no costly transmission pass). */
export const glassMaterial = new MeshPhysicalMaterial({
  color: "#0e141b",
  metalness: 0,
  roughness: 0.03,
  ior: 1.52,
  specularIntensity: 1,
  clearcoat: 1,
  clearcoatRoughness: 0.02,
  envMapIntensity: 1.5,
});
export const rubberMaterial = new MeshStandardMaterial({ color: "#151619", roughness: 0.88 });
export const rimMaterial = new MeshStandardMaterial({ color: "#b9bec6", metalness: 0.92, roughness: 0.22 });
export const darkRimMaterial = new MeshStandardMaterial({ color: "#2a2d33", metalness: 0.7, roughness: 0.35 });
export const trimMaterial = new MeshStandardMaterial({ color: "#121419", roughness: 0.45, metalness: 0.4 });
export const chromeMaterial = new MeshStandardMaterial({ color: "#d9dde2", metalness: 1, roughness: 0.12 });
export const headlightMaterial = new MeshStandardMaterial({ color: "#ffffff", emissive: "#f4f7ff", emissiveIntensity: 3.2 });
export const taillightMaterial = new MeshStandardMaterial({ color: "#3a0408", emissive: "#ff1e2d", emissiveIntensity: 2.6 });

/* ---------- Architecture & props ---------- */

export const navyMaterial = new MeshStandardMaterial({ color: BRAND.navy, roughness: 0.55, metalness: 0.2 });
export const plasterMaterial = new MeshStandardMaterial({ color: "#ece4dc", roughness: 0.9 });
export const concreteMaterial = new MeshStandardMaterial({ color: "#bdb8b0", roughness: 0.95 });
export const slabMaterial = new MeshStandardMaterial({ color: "#f3f1ec", roughness: 0.7 });
export const timberMaterial = new MeshStandardMaterial({ color: "#8a6a4e", roughness: 0.8 });
export const deckMaterial = new MeshStandardMaterial({ color: "#9c7d61", roughness: 0.85 });
export const blackMetalMaterial = new MeshStandardMaterial({ color: "#1c1e22", metalness: 0.6, roughness: 0.4 });
export const canvasMaterial = new MeshStandardMaterial({ color: "#e9e1d3", roughness: 0.95, side: DoubleSide });
export const aluminiumMaterial = new MeshStandardMaterial({ color: "#d3d6da", metalness: 0.75, roughness: 0.3 });
export const graphiteMaterial = new MeshStandardMaterial({ color: "#2b2f36", metalness: 0.65, roughness: 0.42 });
export const steelMaterial = new MeshStandardMaterial({ color: "#7c838c", metalness: 0.8, roughness: 0.38 });
export const screenMaterial = new MeshPhysicalMaterial({ color: "#05070a", roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 });
export const poleMaterial = new MeshStandardMaterial({ color: "#5d6168", metalness: 0.6, roughness: 0.45 });
export const blueMaterial = new MeshStandardMaterial({ color: BRAND.blue, roughness: 0.4 });
export const whiteMaterial = new MeshStandardMaterial({ color: "#fbfbfa", roughness: 0.6 });

export const lampMaterial = new MeshStandardMaterial({ color: "#efe9df", emissive: new Color("#ffcf96"), emissiveIntensity: 0 });
export const bulbMaterial = new MeshStandardMaterial({ color: "#fff3dc", emissive: new Color("#ffc47a"), emissiveIntensity: 0 });
export const interiorGlowMaterial = new MeshStandardMaterial({ color: "#2c2621", emissive: new Color("#ffb877"), emissiveIntensity: 0.25, roughness: 1 });
export const storefrontGlassMaterial = new MeshPhysicalMaterial({
  color: "#1b2027",
  metalness: 0.1,
  roughness: 0.05,
  transparent: true,
  opacity: 0.55,
  envMapIntensity: 1.4,
});
