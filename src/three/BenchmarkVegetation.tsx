"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2 } from "three";
import { ASSETS } from "@/assets";
import { journey } from "@/journey/controller";
import Instanced, { type InstanceTransform } from "./Instanced";
import { cardMaterial } from "./materials";
import { BENCHMARK_U, mulberry32, nearBoard, placeAt, roadDistance } from "./path";
import { fbm2 } from "./noise";
import { heightAt } from "./terrain";
import { useQuality } from "./quality";
import { photoBroadleaf, photoGrassClump, shrub } from "./vegetation";
import { applyWind, wind } from "./wind";

/**
 * Stage B visual benchmark — opening highway stretch only.
 * Trees, shrubs and verge grass use card atlases stamped from CC0 Poly Haven scans,
 * photographic bark, and the shared wind field. Landscape skips its own vegetation here.
 */

function useBenchmarkAssets() {
  return useMemo(() => {
    const v = ASSETS.vegetation!;
    const loader = new TextureLoader();
    const tex = (url: string, color = true) => {
      const t = loader.load(url);
      if (color) t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const leaf = cardMaterial(tex(v.leafSpray), "#d3dabf", 0.45);
    const grass = cardMaterial(tex(v.grassClump), "#a7b47c", 0.42);
    const shrubM = cardMaterial(tex(v.shrubSpray), "#d4dcbb", 0.45);
    // Foliage is thin and translucent: let the HDRI fill reach crowns seen from below/against the sky.
    leaf.material.envMapIntensity = 1.3;
    shrubM.material.envMapIntensity = 1.4;
    grass.material.envMapIntensity = 1.0;
    for (const [m, mode, key] of [
      [leaf, "tree", "leaf"],
      [grass, "grass", "grass"],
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
    return { leaf, grass, shrub: shrubM, bark };
  }, []);
}

function tint(rnd: () => number, base = 1, spread = 0.26) {
  const v = base - spread / 2 + rnd() * spread;
  const warm = (rnd() - 0.5) * 0.12;
  return new Color(v * (1 + warm), v, v * (1 - warm * 1.2));
}

function scatter() {
  const rnd = mulberry32(2026);
  const [u0, u1] = BENCHMARK_U;
  const trees: InstanceTransform[][] = [[], [], []];
  const shrubs: InstanceTransform[] = [];
  const grass: InstanceTransform[] = [];

  const at = (u: number, lateral: number) => {
    const p = placeAt(Math.min(1, Math.max(0, u)), lateral);
    if (u < 0) p.z += -u * 600; // road continues behind the start
    return p;
  };

  // Trees: specimens along the verge, woodland patches further out.
  for (let i = 0; i < 1400; i++) {
    const u = u0 + rnd() * (u1 - u0);
    const lateral = (rnd() < 0.5 ? -1 : 1) * (13 + Math.pow(rnd(), 1.3) * 62);
    const p = at(u, lateral);
    const d = roadDistance(p.x, p.z);
    if (d < 12.5 || d > 75 || nearBoard(p.x, p.z, 10)) continue;
    const patch = fbm2(p.x * 0.02 + 5, p.z * 0.02 - 2, 3);
    if (rnd() > (d < 30 ? 0.16 : patch > 0.5 ? 0.5 : 0.05)) continue;
    const s = 0.85 + rnd() * 0.5;
    trees[i % 3].push({
      position: [p.x, heightAt(p.x, p.z) - 0.15, p.z],
      rotationY: rnd() * Math.PI * 2,
      tilt: (rnd() - 0.5) * 0.05,
      scale: [s, s * (0.9 + rnd() * 0.25), s],
      color: tint(rnd),
    });
  }

  // Shrubs at the woodland edge and along the verge.
  for (let i = 0; i < 900 && shrubs.length < 150; i++) {
    const u = u0 + rnd() * (u1 - u0);
    const p = at(u, (rnd() < 0.5 ? -1 : 1) * (8.5 + rnd() * 40));
    if (roadDistance(p.x, p.z) < 8.2 || nearBoard(p.x, p.z, 6)) continue;
    const s = 0.45 + rnd() * 0.55;
    shrubs.push({ position: [p.x, heightAt(p.x, p.z) - 0.08, p.z], rotationY: rnd() * 6.28, scale: [s, s * (0.7 + rnd() * 0.4), s], color: tint(rnd, 0.95, 0.3) });
  }

  // Verge + meadow grass: dense near the road edge, thinning outward, bare patches by noise.
  for (let i = 0; i < 26000 && grass.length < 5200; i++) {
    const u = u0 + rnd() * (u1 - u0);
    const p = at(u, (rnd() < 0.5 ? -1 : 1) * (6.2 + Math.pow(rnd(), 1.7) * 34));
    if (roadDistance(p.x, p.z) < 6.1 || nearBoard(p.x, p.z, 3)) continue;
    if (fbm2(p.x * 0.06, p.z * 0.06, 2) < 0.36) continue;
    const s = 0.65 + rnd() * 0.75;
    grass.push({
      position: [p.x, heightAt(p.x, p.z) - 0.04, p.z],
      rotationY: rnd() * Math.PI,
      scale: [s, s * (0.75 + rnd() * 0.6), s],
      color: tint(rnd, 1, 0.34),
    });
  }
  return { trees, shrubs, grass };
}

export default function BenchmarkVegetation() {
  const quality = useQuality();
  const mats = useBenchmarkAssets();
  const geo = useMemo(() => ({ trees: [11, 23, 37].map((s) => photoBroadleaf(s)), grass: photoGrassClump(), shrub: shrub(907) }), []);
  const d = useMemo(scatter, []);
  // Alpha-tested grass is fill-rate bound: thin it on lower tiers (items are already randomly ordered).
  const grassItems = useMemo(() => d.grass.slice(0, Math.round(d.grass.length * (quality === "high" ? 0.7 : quality === "medium" ? 0.5 : 0.3))), [d, quality]);

  useFrame((state) => {
    wind.time.value = state.clock.elapsedTime;
    const reduced = journey.getSnapshot().reducedMotion;
    wind.strength.value = reduced ? 0 : quality === "low" ? 0.5 : 1;
  });

  if (!ASSETS.vegetation) return null;
  return (
    <group>
      {geo.trees.map((t, i) => (
        <group key={i}>
          <Instanced geometry={t.wood} material={mats.bark} items={d.trees[i]} castShadow receiveShadow />
          <Instanced geometry={t.foliage} material={mats.leaf.material} items={d.trees[i]} castShadow depthMaterial={mats.leaf.depth} />
        </group>
      ))}
      {/* Low shrubs: no shadow casting (measurable cost on integrated GPUs, little visible benefit). */}
      <Instanced geometry={geo.shrub} material={mats.shrub.material} items={d.shrubs} />
      <Instanced geometry={geo.grass} material={mats.grass.material} items={grassItems} depthMaterial={mats.grass.depth} />
    </group>
  );
}
