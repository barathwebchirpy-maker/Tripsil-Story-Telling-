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

/**
 * Shared materials. Environment-dependent colours (terrain, foliage, lamps)
 * are updated every frame by <Atmosphere />.
 * Client-only module (imported only from the dynamically loaded scene).
 */

/* ---------- Textures: production PBR sets from ASSETS when provided, else procedural ---------- */

function loadPbr(set: PbrSet, repeatX: number, repeatY: number) {
  const loader = new TextureLoader();
  const load = (url: string, color: boolean) => {
    const t = loader.load(url);
    if (color) t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 8;
    return t;
  };
  return { map: load(set.color, true), normalMap: load(set.normal, false), roughnessMap: load(set.roughness, false) };
}

const asphalt = ASSETS.asphalt ? loadPbr(ASSETS.asphalt, 1, 8 / ASSETS.asphalt.tileMeters) : asphaltSet();
const ground = ASSETS.terrain ? loadPbr(ASSETS.terrain, 1, 1) : groundSet();
/** Terrain spans 2600 m; tile the detail texture every ~9 m. */
export const TERRAIN_REPEAT = ASSETS.terrain ? 2600 / ASSETS.terrain.tileMeters : 290;
ground.map.repeat.set(TERRAIN_REPEAT, TERRAIN_REPEAT);
ground.normalMap.repeat.set(TERRAIN_REPEAT, TERRAIN_REPEAT);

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

export const asphaltMaterial = new MeshStandardMaterial({
  color: "#4a4d53",
  map: asphalt.map,
  roughnessMap: asphalt.roughnessMap,
  normalMap: asphalt.normalMap,
  normalScale: new Vector2(0.55, 0.55),
  roughness: 0.95,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
export const shoulderMaterial = new MeshStandardMaterial({
  color: "#86827a",
  map: asphalt.map,
  normalMap: asphalt.normalMap,
  roughness: 1,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
});
export const lineMaterial = new MeshStandardMaterial({
  color: "#e4e2db",
  roughness: 0.55,
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -4,
});
export const guardrailMaterial = new MeshStandardMaterial({ color: "#aeb3b9", metalness: 0.85, roughness: 0.38, side: DoubleSide });

/* ---------- Vegetation & rock (instance colours add per-plant variation) ---------- */

/** Alpha-cut foliage card material + matching depth material so shadows follow the leaf shapes. */
function cardMaterial(map: Texture, color: string) {
  const material = new MeshStandardMaterial({ color, map, alphaTest: 0.38, side: DoubleSide, roughness: 0.85 });
  // Cards carry authored crown/ground normals; don't flip them on back faces
  // (three.js does for DoubleSide), otherwise half the cards render unlit black.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      ShaderChunk.normal_fragment_begin.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;"),
    );
  };
  material.customProgramCacheKey = () => "foliage-card";
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.38 });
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
export const glassMaterial = new MeshPhysicalMaterial({
  color: "#0a111c",
  metalness: 0.25,
  roughness: 0.04,
  clearcoat: 1,
  clearcoatRoughness: 0,
  envMapIntensity: 1.6,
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
