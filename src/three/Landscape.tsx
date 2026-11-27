"use client";

import { useMemo } from "react";
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, PlaneGeometry } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CAFE_LATERAL, CAFE_T, ENV_BLEND } from "@/journey/config";
import Instanced, { type InstanceTransform } from "./Instanced";
import { noise3, fbm2 } from "./noise";
import { heightAt, groundTone } from "./terrain";
import { ROAD_LENGTH, benchmarkWeight, facingRoad, journeyU, mulberry32, nearBoard, placeAt, posHash, roadDistance } from "./path";
import {
  barkMaterial,
  grassDepthMaterial,
  grassMaterial,
  lampMaterial,
  leafDepthMaterial,
  leafMaterial,
  needleDepthMaterial,
  needleMaterial,
  poleMaterial,
  rockMaterial,
  terrainMaterial,
} from "./materials";
import { broadleaf, conifer, cypress, grassClump, shrub, umbrellaPine, type Detail, type TreeGeometry } from "./vegetation";

/* ---------- Geometry ---------- */

type Species = "broadleaf" | "conifer" | "cypress" | "umbrella";
const SPECIES: Species[] = ["broadleaf", "conifer", "cypress", "umbrella"];
const BUILDERS: Record<Species, (seed: number, d: Detail) => TreeGeometry> = { broadleaf, conifer, cypress, umbrella: umbrellaPine };
const FOLIAGE: Record<Species, "leaf" | "needle"> = { broadleaf: "leaf", conifer: "needle", cypress: "needle", umbrella: "needle" };
const VARIANTS = 2;

/** Rock: welded dodecahedron pushed by noise. */
function rockGeometry() {
  const geo = new DodecahedronGeometry(1, 1).scale(1.2, 0.6, 1);
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  const g = mergeVertices(geo);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n = (noise3(x * 1.3 + 51, y * 1.3 - 51, z * 1.3) - 0.5) * 0.45;
    const len = Math.hypot(x, y, z) || 1;
    p.setXYZ(i, x + (x / len) * n, y + (y / len) * n, z + (z / len) * n);
  }
  g.computeVertexNormals();
  return g.translate(0, 0.2, 0);
}

function buildGeometries() {
  const trees = {} as Record<Species, { near: TreeGeometry[]; far: TreeGeometry }>;
  SPECIES.forEach((s, si) => {
    trees[s] = {
      near: Array.from({ length: VARIANTS }, (_, v) => BUILDERS[s](100 + si * 10 + v, "near")),
      far: BUILDERS[s](200 + si, "far"),
    };
  });
  return {
    trees,
    shrub: shrub(301),
    grass: grassClump(),
    rock: rockGeometry(),
    pole: new CylinderGeometry(0.06, 0.11, 8, 10).translate(0, 4, 0),
    arm: new BoxGeometry(0.07, 0.07, 2.2).translate(0, 7.92, 1.05),
    head: new BoxGeometry(0.28, 0.07, 0.7).translate(0, 7.86, 2.0),
  };
}

function buildTerrain() {
  const size = 2600;
  const seg = 180;
  const g = new PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(0, 0, -340);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const h = heightAt(x, z);
    p.setY(i, h);
    const t = groundTone(x, z, h);
    colors[i * 3] = t * 1.02;
    colors[i * 3 + 1] = t;
    colors[i * 3 + 2] = t * 0.96;
  }
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g as BufferGeometry;
}

/* ---------- Scattering ---------- */

const CAFE = placeAt(journeyU(CAFE_T), CAFE_LATERAL);
const CAFE_REGION_U = journeyU((ENV_BLEND[0] + ENV_BLEND[1]) / 2);

function tint(rnd: () => number, base = 1, spread = 0.34) {
  const v = base - spread / 2 + rnd() * spread;
  const warm = (rnd() - 0.5) * 0.1;
  return new Color(v * (1 + warm), v, v * (1 - warm));
}

type Bucket = { near: InstanceTransform[][]; far: InstanceTransform[] };

function scatter() {
  const rnd = mulberry32(11);
  const trees = Object.fromEntries(SPECIES.map((s) => [s, { near: Array.from({ length: VARIANTS }, () => []), far: [] } as Bucket])) as Record<Species, Bucket>;
  const shrubs: InstanceTransform[] = [];
  const rocks: InstanceTransform[] = [];
  const grass: InstanceTransform[] = [];

  for (let i = 0; i < 9000; i++) {
    const u = rnd() * 1.04 - 0.02;
    const sign = rnd() < 0.5 ? -1 : 1;
    const lateral = sign * (13 + Math.pow(rnd(), 1.5) * 240);
    const p = placeAt(Math.min(1, Math.max(0, u)), lateral);
    if (u < 0) p.z += -u * 600;
    const d = roadDistance(p.x, p.z);
    if (d < 12.5) continue;
    if (d < 75 && posHash(p.x, p.z) < benchmarkWeight(u)) continue; // replaced by <BenchmarkVegetation /> (cross-faded)
    if (Math.hypot(p.x - CAFE.x, p.z - CAFE.z) < 34) continue;
    if (nearBoard(p.x, p.z)) continue;

    // Natural clustering: woodland patches away from the road, sparse specimens near it.
    const patch = fbm2(p.x * 0.012 + 5, p.z * 0.012 - 2, 3);
    const keep = d < 40 ? 0.22 : patch > 0.55 ? 0.6 : 0.03;
    if (rnd() > keep) continue;

    const s = 0.85 + rnd() * 0.45;
    const item: InstanceTransform = {
      position: [p.x, heightAt(p.x, p.z) - 0.15, p.z],
      rotationY: rnd() * Math.PI * 2,
      tilt: (rnd() - 0.5) * 0.05,
      scale: [s, s * (0.9 + rnd() * 0.25), s],
      color: tint(rnd),
    };
    const cafeRegion = u > CAFE_REGION_U + (rnd() - 0.5) * 0.08;
    const species: Species = cafeRegion ? (rnd() < 0.45 ? "cypress" : rnd() < 0.6 ? "umbrella" : "broadleaf") : rnd() < 0.55 ? "conifer" : "broadleaf";
    if (d < 60) trees[species].near[i % VARIANTS].push(item);
    else trees[species].far.push(item);
  }

  for (let i = 0; i < 1600 && shrubs.length + rocks.length < 460; i++) {
    const u = rnd();
    const lateral = (rnd() < 0.5 ? -1 : 1) * (8.5 + rnd() * 50);
    const p = placeAt(u, lateral);
    if (roadDistance(p.x, p.z) < 8.2 || nearBoard(p.x, p.z, 6) || Math.hypot(p.x - CAFE.x, p.z - CAFE.z) < 30) continue;
    if (posHash(p.x, p.z) < benchmarkWeight(u)) continue;
    const s = 0.6 + rnd() * 0.9;
    const item: InstanceTransform = {
      position: [p.x, heightAt(p.x, p.z) - 0.1, p.z],
      rotationY: rnd() * 6.28,
      scale: [s, s * (0.7 + rnd() * 0.5), s],
      color: tint(rnd, 0.95, 0.35),
    };
    if (rnd() < 0.2) rocks.push({ ...item, color: tint(rnd, 1, 0.25), scale: [s * 0.9, s * 0.7, s * 0.9] });
    else shrubs.push(item);
  }

  // Verge and meadow grass: dense near the road, thinning outwards.
  for (let i = 0; i < 16000 && grass.length < 7000; i++) {
    const u = rnd();
    const lateral = (rnd() < 0.5 ? -1 : 1) * (6.4 + Math.pow(rnd(), 1.8) * 34);
    const p = placeAt(u, lateral);
    if (roadDistance(p.x, p.z) < 6.2 || nearBoard(p.x, p.z, 3) || Math.hypot(p.x - CAFE.x, p.z - CAFE.z) < 24) continue;
    if (posHash(p.x, p.z) < benchmarkWeight(u)) continue;
    if (fbm2(p.x * 0.05, p.z * 0.05, 2) < 0.38) continue; // bare patches
    const s = 0.7 + rnd() * 0.8;
    grass.push({
      position: [p.x, heightAt(p.x, p.z) - 0.05, p.z],
      rotationY: rnd() * Math.PI,
      scale: [s, s * (0.8 + rnd() * 0.6), s],
      color: tint(rnd, 1, 0.4),
    });
  }

  // Street lights on the right shoulder, ~32 m apart.
  const poles: InstanceTransform[] = [];
  const step = 32 / ROAD_LENGTH;
  for (let u = 0.02; u < 0.99; u += step) {
    const p = placeAt(u, 6.6);
    if (nearBoard(p.x, p.z, 7) || Math.hypot(p.x - CAFE.x, p.z - CAFE.z) < 26) continue;
    poles.push({ position: [p.x, p.y, p.z], rotationY: facingRoad(u, 1), scale: [1, 1, 1] });
  }

  return { trees, shrubs, rocks, grass, poles };
}

/** Terrain, vegetation, rocks and street lighting for the whole route. */
export default function Landscape() {
  const geo = useMemo(buildGeometries, []);
  const terrain = useMemo(buildTerrain, []);
  const d = useMemo(scatter, []);

  return (
    <group>
      <mesh geometry={terrain} material={terrainMaterial} receiveShadow />

      {SPECIES.map((s) => {
        const foliage = FOLIAGE[s] === "leaf" ? leafMaterial : needleMaterial;
        const depth = FOLIAGE[s] === "leaf" ? leafDepthMaterial : needleDepthMaterial;
        return (
          <group key={s}>
            {geo.trees[s].near.map((t, v) => (
              <group key={v}>
                <Instanced geometry={t.wood} material={barkMaterial} items={d.trees[s].near[v]} castShadow />
                <Instanced geometry={t.foliage} material={foliage} items={d.trees[s].near[v]} castShadow depthMaterial={depth} />
              </group>
            ))}
            <Instanced geometry={geo.trees[s].far.wood} material={barkMaterial} items={d.trees[s].far} />
            <Instanced geometry={geo.trees[s].far.foliage} material={foliage} items={d.trees[s].far} />
          </group>
        );
      })}

      <Instanced geometry={geo.shrub} material={leafMaterial} items={d.shrubs} castShadow depthMaterial={leafDepthMaterial} />
      <Instanced geometry={geo.grass} material={grassMaterial} items={d.grass} depthMaterial={grassDepthMaterial} />
      <Instanced geometry={geo.rock} material={rockMaterial} items={d.rocks} castShadow receiveShadow />

      <Instanced geometry={geo.pole} material={poleMaterial} items={d.poles} castShadow />
      <Instanced geometry={geo.arm} material={poleMaterial} items={d.poles} />
      <Instanced geometry={geo.head} material={lampMaterial} items={d.poles} />
    </group>
  );
}
