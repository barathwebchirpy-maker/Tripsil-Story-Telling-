"use client";

import { Suspense, useMemo, useRef } from "react";
import { ASSETS } from "@/assets";
import GltfModel from "./GltfModel";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { BoxGeometry, CylinderGeometry, MeshPhysicalMaterial, MeshStandardMaterial, PointLight, SphereGeometry } from "three";
import { shrub, cypress } from "./vegetation";
import { signTexture } from "./textures";
import { CAFE_LATERAL, CAFE_T } from "@/journey/config";
import { journey } from "@/journey/controller";
import Instanced, { type InstanceTransform } from "./Instanced";
import { CarShell, StaticWheels } from "./Car";
import {
  blackMetalMaterial,
  bulbMaterial,
  canvasMaterial,
  concreteMaterial,
  deckMaterial,
  barkMaterial,
  chromeMaterial,
  interiorGlowMaterial,
  leafDepthMaterial,
  leafMaterial,
  needleDepthMaterial,
  needleMaterial,
  navyMaterial,
  plasterMaterial,
  slabMaterial,
  storefrontGlassMaterial,
  timberMaterial,
  whiteMaterial,
  blueMaterial,
  lineMaterial,
} from "./materials";
import { environmentMix, facingRoad, journeyU, placeAt } from "./path";

const lotMaterial = new MeshStandardMaterial({
  color: "#55585e",
  roughness: 0.92,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
const gravelMaterial = new MeshStandardMaterial({
  color: "#b3a893",
  roughness: 1,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
});
const paverMaterial = new MeshStandardMaterial({
  color: "#c9c2b6",
  roughness: 0.9,
  polygonOffset: true,
  polygonOffsetFactor: -3,
  polygonOffsetUnits: -3,
});
const signMaterial = new MeshStandardMaterial({
  map: signTexture("Café", ""),
  emissive: "#ffffff",
  emissiveIntensity: 0.25,
  roughness: 0.6,
});
signMaterial.emissiveMap = signMaterial.map;

const parkedPaint = {
  pearl: new MeshPhysicalMaterial({ color: "#e7e5e1", roughness: 0.3, clearcoat: 1, metalness: 0.3 }),
  graphite: new MeshPhysicalMaterial({ color: "#3a3e45", roughness: 0.32, clearcoat: 1, metalness: 0.5 }),
};

const CAFE_U = journeyU(CAFE_T);
const cafePosition = placeAt(CAFE_U, CAFE_LATERAL);
const cafeYaw = facingRoad(CAFE_U, 1);

/** Keep the light count stable while the distant café geometry is prepared. Adding even an
 * unlit point light later changes the shader program of every lit material in the scene. */
export function CafeLight() {
  const light = useRef<PointLight>(null);
  useFrame(() => { if (light.current) light.current.intensity = environmentMix(journey.progress) * 60; });
  return <group position={cafePosition} rotation-y={cafeYaw}>
    <pointLight ref={light} position={[0, 3.2, 4.5]} color="#ffc68f" distance={34} decay={2} intensity={0} />
  </group>;
}

function Table({ x, z, parasol }: { x: number; z: number; parasol?: boolean }) {
  return (
    <group position={[x, 0.38, z]}>
      <mesh position={[0, 0.74, 0]} material={whiteMaterial} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.04, 28]} />
      </mesh>
      <mesh position={[0, 0.37, 0]} material={blackMetalMaterial}>
        <cylinderGeometry args={[0.035, 0.035, 0.74, 8]} />
      </mesh>
      <mesh position={[0, 0.01, 0]} material={blackMetalMaterial}>
        <cylinderGeometry args={[0.25, 0.25, 0.02, 16]} />
      </mesh>
      {[0.9, -0.9].map((cx) => (
        <group key={cx} position={[cx, 0, 0]} rotation-y={cx > 0 ? -Math.PI / 2 : Math.PI / 2}>
          <mesh position={[0, 0.45, 0]} material={timberMaterial} castShadow>
            <boxGeometry args={[0.44, 0.04, 0.42]} />
          </mesh>
          <mesh position={[0, 0.72, -0.2]} material={timberMaterial} castShadow>
            <boxGeometry args={[0.44, 0.5, 0.03]} />
          </mesh>
          <mesh position={[0, 0.22, 0]} material={blackMetalMaterial}>
            <boxGeometry args={[0.4, 0.44, 0.38]} />
          </mesh>
        </group>
      ))}
      {parasol && (
        <>
          <mesh position={[0, 1.35, 0]} material={blackMetalMaterial}>
            <cylinderGeometry args={[0.025, 0.025, 2.7, 6]} />
          </mesh>
          <mesh position={[0, 2.6, 0]} rotation-y={Math.PI / 4} material={canvasMaterial} castShadow>
            <coneGeometry args={[1.9, 0.5, 4, 1, true]} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Roadside café: modern pavilion with cantilevered roof, full-height glazing,
 * timber feature wall, terrace with string lights, planters and a car park.
 * Local +Z faces the road.
 */
export default function CafeScenery() {
  const geo = useMemo(
    () => ({
      slat: new BoxGeometry(0.08, 3.5, 0.12).translate(0, 2.05, 0),
      bulb: new SphereGeometry(0.06, 8, 6),
      planterShrub: shrub(411),
      bayLine: new BoxGeometry(0.1, 0.01, 4.6),
      cypress: cypress(412, "near"),
      bollard: new CylinderGeometry(0.09, 0.1, 0.9, 12).translate(0, 0.45, 0),
    }),
    [],
  );

  const items = useMemo(() => {
    const slats: InstanceTransform[] = Array.from({ length: 16 }, (_, i) => ({ position: [-7.4 + i * 0.2, 0.3, 0.45], scale: [1, 1, 1] }));
    const bulbs: InstanceTransform[] = [];
    for (const row of [{ z: 7.2 }, { z: 4.6 }]) {
      const n = 20;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        bulbs.push({ position: [-7.6 + 15.2 * t, 3.5 - Math.sin(t * Math.PI) * 0.4, row.z], scale: [1, 1, 1] });
      }
    }
    const shrubs: InstanceTransform[] = [];
    for (const x of [-7, -5.6, -4.2, 4.2, 5.6, 7]) shrubs.push({ position: [x, 0.75, 7.7], rotationY: x, scale: [0.75, 0.6, 0.6] });
    const bays: InstanceTransform[] = [0, 1, 2, 3].map((i) => ({ position: [9.4 + i * 2.8, 0.045, 13], scale: [1, 1, 1] }));
    const cypress: InstanceTransform[] = [-10.5, -9.2, 10.2].map((x, i) => ({ position: [x, 0, -4.5 + i], scale: [1, 1 + i * 0.12, 1] }));
    const bollards: InstanceTransform[] = [-6, -3, 0, 3, 6].map((x) => ({ position: [x, 0.3, 9.6], scale: [1, 1, 1] }));
    return { slats, bulbs, shrubs, bays, cypress, bollards };
  }, []);

  return (
    <group position={cafePosition} rotation-y={cafeYaw}>
      {/* Ground: gravel forecourt + car park with bay markings */}
      <mesh rotation-x={-Math.PI / 2} position={[1, 0.02, 5]} material={gravelMaterial} receiveShadow>
        <planeGeometry args={[40, 26]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[13.6, 0.03, 13]} material={lotMaterial} receiveShadow>
        <planeGeometry args={[12.5, 6]} />
      </mesh>
      <Instanced geometry={geo.bayLine} material={lineMaterial} items={items.bays} />
      <group position={[10.8, 0.03, 13]} rotation-y={Math.PI}>
        <CarShell paint={parkedPaint.pearl} details={false} />
        <StaticWheels />
      </group>
      <group position={[16.4, 0.03, 13]} rotation-y={Math.PI}>
        <CarShell paint={parkedPaint.graphite} details={false} />
        <StaticWheels />
      </group>

      {ASSETS.cafe && (
        <Suspense fallback={null}>
          <GltfModel url={ASSETS.cafe} />
        </Suspense>
      )}
      {/* Procedural building (placeholder, hidden when a café GLB is configured) */}
      <group visible={!ASSETS.cafe}>
      {/* Plinth + building */}
      <mesh position={[0, 0.15, 0.5]} material={concreteMaterial} receiveShadow castShadow>
        <boxGeometry args={[18, 0.3, 14]} />
      </mesh>
      <mesh position={[0, 2.1, -3.2]} material={plasterMaterial} castShadow receiveShadow>
        <boxGeometry args={[15, 3.6, 5.6]} />
      </mesh>
      <mesh position={[1.2, 1.95, 0.1]} material={interiorGlowMaterial}>
        <boxGeometry args={[11.6, 3.1, 0.05]} />
      </mesh>
      <mesh position={[1.2, 1.95, 0.42]} material={storefrontGlassMaterial}>
        <boxGeometry args={[11.6, 3.2, 0.04]} />
      </mesh>
      {[-4.6, -1.7, 1.2, 4.1, 7].map((x) => (
        <mesh key={x} position={[x, 1.95, 0.46]} material={blackMetalMaterial}>
          <boxGeometry args={[0.06, 3.2, 0.08]} />
        </mesh>
      ))}
      <mesh position={[1.2, 3.0, 0.46]} material={blackMetalMaterial}>
        <boxGeometry args={[11.6, 0.05, 0.08]} />
      </mesh>
      {/* Timber feature wall */}
      <mesh position={[-6, 2.05, 0.05]} material={timberMaterial}>
        <boxGeometry args={[3.2, 3.5, 0.3]} />
      </mesh>
      <Instanced geometry={geo.slat} material={timberMaterial} items={items.slats} castShadow />

      {/* Cantilevered roof slab with dark fascia */}
      <mesh position={[0, 4.12, 0.6]} material={slabMaterial} castShadow receiveShadow>
        <boxGeometry args={[17.2, 0.28, 11.6]} />
      </mesh>
      <mesh position={[0, 3.95, 0.6]} material={blackMetalMaterial}>
        <boxGeometry args={[17.25, 0.06, 11.65]} />
      </mesh>
      {[-8.2, 8.2].map((x) => (
        <mesh key={x} position={[x, 2.1, 6.1]} material={blackMetalMaterial} castShadow>
          <boxGeometry args={[0.12, 3.9, 0.12]} />
        </mesh>
      ))}

      {/* Terrace */}
      <mesh position={[0, 0.34, 4.2]} material={deckMaterial} receiveShadow>
        <boxGeometry args={[16.4, 0.08, 7.4]} />
      </mesh>
      <Table x={-4.8} z={2.4} />
      <Table x={-1.2} z={2.6} />
      <Table x={2.4} z={2.4} />
      <Table x={-3.2} z={6.4} parasol />
      <Table x={3.6} z={6.4} parasol />
      {[-7.8, 7.8].map((x) => (
        <mesh key={x} position={[x, 2.0, 7.4]} material={blackMetalMaterial}>
          <cylinderGeometry args={[0.04, 0.04, 3.4, 8]} />
        </mesh>
      ))}
      <Instanced geometry={geo.bulb} material={bulbMaterial} items={items.bulbs} />

      {/* Planters along the terrace edge */}
      {[-5.6, 5.6].map((x) => (
        <mesh key={x} position={[x, 0.65, 7.7]} material={concreteMaterial} castShadow>
          <boxGeometry args={[4.4, 0.7, 0.8]} />
        </mesh>
      ))}
      <Instanced geometry={geo.planterShrub} material={leafMaterial} items={items.shrubs} castShadow depthMaterial={leafDepthMaterial} />
      <Instanced geometry={geo.cypress.wood} material={barkMaterial} items={items.cypress} />
      <Instanced geometry={geo.cypress.foliage} material={needleMaterial} items={items.cypress} castShadow depthMaterial={needleDepthMaterial} />
      <Instanced geometry={geo.bollard} material={blackMetalMaterial} items={items.bollards} castShadow />

      {/* Paved forecourt with kerb between the terrace and the car park */}
      <mesh rotation-x={-Math.PI / 2} position={[1, 0.035, 9.9]} material={paverMaterial} receiveShadow>
        <planeGeometry args={[20, 3.2]} />
      </mesh>
      <mesh position={[1, 0.09, 11.55]} material={concreteMaterial} receiveShadow>
        <boxGeometry args={[20, 0.14, 0.18]} />
      </mesh>

      {/* Illuminated fascia sign */}
      <mesh position={[1.2, 3.45, 0.5]} material={signMaterial}>
        <planeGeometry args={[4.2, 1.05]} />
      </mesh>

      {/* Glass entrance door with frame and pull handle */}
      <group position={[5.6, 0.3, 0.5]}>
        <mesh position={[0, 1.2, 0]} material={blackMetalMaterial}>
          <boxGeometry args={[1.3, 2.45, 0.08]} />
        </mesh>
        <mesh position={[0, 1.2, 0.05]} material={storefrontGlassMaterial}>
          <boxGeometry args={[1.14, 2.3, 0.02]} />
        </mesh>
        <mesh position={[-0.42, 1.15, 0.12]} material={chromeMaterial}>
          <boxGeometry args={[0.04, 0.9, 0.04]} />
        </mesh>
      </group>

      </group>

      {/* Totem sign by the road */}
      <group position={[-10.6, 0, 14]}>
        <RoundedBox args={[1.0, 4.4, 0.32]} radius={0.06} smoothness={3} position={[0, 2.2, 0]} material={navyMaterial} castShadow />
        <mesh position={[0, 3.6, 0.17]} material={whiteMaterial}>
          <circleGeometry args={[0.3, 32]} />
        </mesh>
        <mesh position={[0, 3.6, 0.175]} material={blueMaterial}>
          <ringGeometry args={[0.13, 0.19, 32]} />
        </mesh>
        <mesh position={[0, 0.9, 0.17]} material={blueMaterial}>
          <boxGeometry args={[0.6, 0.04, 0.01]} />
        </mesh>
      </group>
    </group>
  );
}
