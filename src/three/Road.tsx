"use client";

import { useMemo } from "react";
import { BoxGeometry, PlaneGeometry, Vector3 } from "three";
import Instanced, { type InstanceTransform } from "./Instanced";
import { asphaltMaterial, guardrailMaterial, lineMaterial, poleMaterial, shoulderMaterial } from "./materials";
import { ROAD_LENGTH, ROAD_WIDTH, createRibbon, createWall, journeyU, placeAt, sampleFrame, yawFacing } from "./path";

const DASH_SPACING = 12; // 3 m line + 9 m gap
const DASH_LENGTH = 3;
const RAIL_LATERAL = -6.4;
const RAIL_END_U = journeyU(0.36);

/** Highway: shoulders, textured asphalt, edge lines, dashed centre line and a guardrail. */
export default function Road() {
  const geo = useMemo(
    () => ({
      shoulder: createRibbon(0, ROAD_WIDTH + 3.6, 0.012),
      asphalt: createRibbon(0, ROAD_WIDTH, 0.03),
      edgeL: createRibbon(-ROAD_WIDTH / 2 + 0.3, 0.15, 0.04),
      edgeR: createRibbon(ROAD_WIDTH / 2 - 0.3, 0.15, 0.04),
      dash: new PlaneGeometry(0.13, DASH_LENGTH).rotateX(-Math.PI / 2),
      rail: createWall(RAIL_LATERAL, 0.55, 0.85, 0, RAIL_END_U, 500),
      post: new BoxGeometry(0.1, 0.8, 0.12).translate(0, 0.4, 0),
    }),
    [],
  );

  const items = useMemo(() => {
    const dashes: InstanceTransform[] = [];
    const posts: InstanceTransform[] = [];
    const pos = new Vector3();
    const tan = new Vector3();
    const side = new Vector3();
    for (let s = 0; s < ROAD_LENGTH; s += DASH_SPACING) {
      sampleFrame(s / ROAD_LENGTH, pos, tan, side);
      dashes.push({ position: [pos.x, pos.y + 0.04, pos.z], rotationY: yawFacing(tan), scale: [1, 1, 1] });
    }
    for (let s = 0; s < RAIL_END_U * ROAD_LENGTH; s += 4) {
      const u = s / ROAD_LENGTH;
      const p = placeAt(u, RAIL_LATERAL - 0.08);
      sampleFrame(u, pos, tan, side);
      posts.push({ position: [p.x, p.y, p.z], rotationY: yawFacing(tan), scale: [1, 1, 1] });
    }
    return { dashes, posts };
  }, []);

  return (
    <group>
      <mesh geometry={geo.shoulder} material={shoulderMaterial} receiveShadow />
      <mesh geometry={geo.asphalt} material={asphaltMaterial} receiveShadow />
      <mesh geometry={geo.edgeL} material={lineMaterial} receiveShadow />
      <mesh geometry={geo.edgeR} material={lineMaterial} receiveShadow />
      <Instanced geometry={geo.dash} material={lineMaterial} items={items.dashes} receiveShadow />
      <mesh geometry={geo.rail} material={guardrailMaterial} castShadow receiveShadow />
      <Instanced geometry={geo.post} material={poleMaterial} items={items.posts} castShadow />
    </group>
  );
}
