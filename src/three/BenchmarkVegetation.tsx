"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2, type Texture } from "three";
import { ASSETS } from "@/assets";
import { journey } from "@/journey/controller";
import Instanced, { type InstanceTransform } from "./Instanced";
import { cardMaterial } from "./materials";
import { BENCHMARK_FADE_END, BENCHMARK_U, benchmarkWeight, mulberry32, nearBoard, placeAt, posHash, roadDistance } from "./path";
import { fbm2 } from "./noise";
import { heightAt } from "./terrain";
import { useQuality } from "./quality";
import { photoBroadleaf, photoGrassClump, shrub } from "./vegetation";
import { applyWind, wind } from "./wind";
import { MOBILE } from "./device";

/**
 * Visual benchmark — opening highway stretch only.
 * Trees (two leaf species, 5 near variants + 2 far LODs), shrubs and two grass variants use card
 * atlases stamped from CC0 Poly Haven scans, with photographic bark and the shared wind field.
 * Landscape cross-fades its own vegetation out over the same range (no visible boundary).
 */

/** Trees nearer than this to the road use the full-detail crown; beyond it the far LOD (no shadows). */
const NEAR_TREE_M = MOBILE ? 22 : 34; // phones switch to the far LOD sooner
const NEAR_VARIANTS = [11, 23, 37, 53, 71];
const FAR_VARIANTS = [101, 131];

function useBenchmarkAssets() {
  return useMemo(() => {
    const v = ASSETS.vegetation!;
    const loader = new TextureLoader();
    const tex = (url: string, color = true): Texture => {
      const t = loader.load(url);
      if (color) t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const leafTex = tex(v.leafSpray);
    const roundTex = tex(v.shrubSpray);
    const leaf = cardMaterial(leafTex, "#d3dabf", 0.45);
    const round = cardMaterial(roundTex, "#cdd6b4", 0.45); // second species: rounder leaves
    const grassA = cardMaterial(tex(v.grassClump), "#a7b47c", 0.42);
    const grassB = cardMaterial(tex(v.grassClumpB ?? v.grassClump), "#b1b384", 0.42);
    const shrubM = cardMaterial(roundTex, "#d4dcbb", 0.45);
    // Thin, translucent foliage: let the HDRI fill reach crowns seen from below / against the sky.
    leaf.material.envMapIntensity = 1.3;
    round.material.envMapIntensity = 1.3;
    shrubM.material.envMapIntensity = 1.4;
    grassA.material.envMapIntensity = grassB.material.envMapIntensity = 1.0;
    for (const [m, mode, key] of [
      [leaf, "tree", "leaf"],
      [round, "tree", "round"],
      [grassA, "grass", "grassA"],
      [grassB, "grass", "grassB"],
      [shrubM, "grass", "shrub"], // low plants bend from the base like grass
    ] as const) {
      applyWind(m.material, mode, key);
      applyWind(m.depth, mode, key + "-depth");
    }
    const barkMap = tex(v.bark.color);
    const barkNormal = tex(v.bark.normal, false);
    for (const t of [barkMap, barkNormal]) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.repeat.set(2, 0.8);
    }
    const bark = new MeshStandardMaterial({ map: barkMap, normalMap: barkNormal, normalScale: new Vector2(1.2, 1.2), roughness: 0.95, color: "#cfc6ba" });
    applyWind(bark, "branch", "bark"); // small branches follow the crown; trunk axis stays fixed
    return { leaf, round, grassA, grassB, shrub: shrubM, bark };
  }, []);
}

function tint(rnd: () => number, base = 1, spread = 0.26) {
  const v = base - spread / 2 + rnd() * spread;
  const warm = (rnd() - 0.5) * 0.12;
  return new Color(v * (1 + warm), v, v * (1 - warm * 1.2));
}

type Buckets = InstanceTransform[][];

function scatter() {
  const rnd = mulberry32(2026);
  const u0 = BENCHMARK_U[0];
  const u1 = BENCHMARK_FADE_END;
  // [species][variant]
  const near: Buckets[] = [NEAR_VARIANTS.map(() => []), NEAR_VARIANTS.map(() => [])];
  const far: Buckets[] = [FAR_VARIANTS.map(() => []), FAR_VARIANTS.map(() => [])];
  const shrubs: InstanceTransform[] = [];
  const grass: InstanceTransform[][] = [[], []];

  const at = (u: number, lateral: number) => {
    const p = placeAt(Math.min(1, Math.max(0, u)), lateral);
    if (u < 0) p.z += -u * 600; // road continues behind the start
    return p;
  };
  // Complement of the Landscape cross-fade (different hash salt → independent, same total density).
  const keep = (u: number, x: number, z: number) => posHash(x, z, 1) < benchmarkWeight(u);

  for (let i = 0; i < 1500; i++) {
    const u = u0 + rnd() * (u1 - u0);
    const lateral = (rnd() < 0.5 ? -1 : 1) * (13 + Math.pow(rnd(), 1.3) * 62);
    const p = at(u, lateral);
    const d = roadDistance(p.x, p.z);
    if (d < 12.5 || d > 75 || nearBoard(p.x, p.z, 10) || !keep(u, p.x, p.z)) continue;
    const patch = fbm2(p.x * 0.02 + 5, p.z * 0.02 - 2, 3);
    if (rnd() > (d < 30 ? 0.16 : patch > 0.5 ? 0.5 : 0.05)) continue;
    const s = 0.8 + rnd() * 0.6;
    const item: InstanceTransform = {
      position: [p.x, heightAt(p.x, p.z) - 0.15, p.z],
      rotationY: rnd() * Math.PI * 2,
      tilt: (rnd() - 0.5) * 0.06,
      scale: [s * (0.9 + rnd() * 0.2), s * (0.85 + rnd() * 0.35), s * (0.9 + rnd() * 0.2)],
      color: tint(rnd, 1, 0.3),
    };
    const species = fbm2(p.x * 0.035 - 9, p.z * 0.035 + 4, 2) > 0.56 ? 1 : 0; // species grow in clusters
    if (d < NEAR_TREE_M) near[species][i % NEAR_VARIANTS.length].push(item);
    else far[species][i % FAR_VARIANTS.length].push(item);
  }

  for (let i = 0; i < 900 && shrubs.length < 150; i++) {
    const u = u0 + rnd() * (u1 - u0);
    const p = at(u, (rnd() < 0.5 ? -1 : 1) * (8.5 + rnd() * 40));
    if (roadDistance(p.x, p.z) < 8.2 || nearBoard(p.x, p.z, 6) || !keep(u, p.x, p.z)) continue;
    const s = 0.45 + rnd() * 0.55;
    shrubs.push({ position: [p.x, heightAt(p.x, p.z) - 0.08, p.z], rotationY: rnd() * 6.28, scale: [s, s * (0.7 + rnd() * 0.4), s], color: tint(rnd, 0.95, 0.3) });
  }

  for (let i = 0; i < 28000 && grass[0].length + grass[1].length < 5400; i++) {
    const u = u0 + rnd() * (u1 - u0);
    const p = at(u, (rnd() < 0.5 ? -1 : 1) * (6.2 + Math.pow(rnd(), 1.7) * 34));
    if (roadDistance(p.x, p.z) < 6.1 || nearBoard(p.x, p.z, 3) || !keep(u, p.x, p.z)) continue;
    if (fbm2(p.x * 0.06, p.z * 0.06, 2) < 0.36) continue;
    const s = 0.65 + rnd() * 0.75;
    // Drier variant in patches (and more of it further from the mown verge).
    const dry = fbm2(p.x * 0.09 + 3, p.z * 0.09 - 8, 2) + roadDistance(p.x, p.z) * 0.006 > 0.6 ? 1 : 0;
    grass[dry].push({
      position: [p.x, heightAt(p.x, p.z) - 0.04, p.z],
      rotationY: rnd() * Math.PI,
      scale: [s, s * (0.75 + rnd() * 0.6), s],
      color: tint(rnd, 1, 0.34),
    });
  }
  return { near, far, shrubs, grass };
}

export default function BenchmarkVegetation() {
  const quality = useQuality();
  const mats = useBenchmarkAssets();
  const geo = useMemo(
    () => ({
      near: NEAR_VARIANTS.map((s) => photoBroadleaf(s, "near")),
      far: FAR_VARIANTS.map((s) => photoBroadleaf(s, "far")),
      grass: photoGrassClump(),
      shrub: shrub(907),
    }),
    [],
  );
  const d = useMemo(scatter, []);
  // Alpha-tested grass is fill-rate bound: thin it on lower tiers (items are randomly ordered).
  const grassShare = (quality === "high" ? 0.7 : quality === "medium" ? 0.5 : 0.3) * (MOBILE ? 0.7 : 1);
  const grass = useMemo(() => d.grass.map((g) => g.slice(0, Math.round(g.length * grassShare))), [d, grassShare]);

  useFrame((state) => {
    wind.time.value = state.clock.elapsedTime;
    const reduced = journey.getSnapshot().reducedMotion;
    wind.strength.value = reduced ? 0 : quality === "low" ? 0.5 : 1;
  });

  if (!ASSETS.vegetation) return null;
  const foliage = [mats.leaf, mats.round];
  return (
    <group>
      {foliage.map((f, sp) => (
        <group key={sp}>
          {geo.near.map((t, i) => (
            <group key={`n${i}`}>
              <Instanced geometry={t.wood} material={mats.bark} items={d.near[sp][i]} castShadow receiveShadow />
              <Instanced geometry={t.foliage} material={f.material} items={d.near[sp][i]} castShadow depthMaterial={f.depth} />
            </group>
          ))}
          {/* Far LOD: fewer, larger cards; no shadow casting (outside the tight shadow frustum anyway). */}
          {geo.far.map((t, i) => (
            <group key={`f${i}`}>
              <Instanced geometry={t.wood} material={mats.bark} items={d.far[sp][i]} />
              <Instanced geometry={t.foliage} material={f.material} items={d.far[sp][i]} />
            </group>
          ))}
        </group>
      ))}
      {/* Low shrubs: no shadow casting (measurable cost on integrated GPUs, little visible benefit). */}
      <Instanced geometry={geo.shrub} material={mats.shrub.material} items={d.shrubs} />
      {grass.map((g, i) => (
        <Instanced key={i} geometry={geo.grass} material={i ? mats.grassB.material : mats.grassA.material} items={g} />
      ))}
    </group>
  );
}
