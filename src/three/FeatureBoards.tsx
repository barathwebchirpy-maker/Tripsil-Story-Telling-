"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import { Group, MathUtils } from "three";
import { BOARD_LEAD, BOARD_TRAIL, FEATURES, type Feature } from "@/journey/config";
import { createBoardFace } from "./boardFace";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import BoardCard, { BOARD_PX } from "@/components/boards/BoardCard";
import { BOARD_PLACEMENTS } from "./path";
import { BoxGeometry, CylinderGeometry, MeshStandardMaterial } from "three";
import { aluminiumMaterial, concreteMaterial, graphiteMaterial, screenMaterial, steelMaterial } from "./materials";

/** drei <Html transform>: 1 CSS px = DISTANCE_FACTOR / 400 world units. */
const DISTANCE_FACTOR = 3.2;
const PX = DISTANCE_FACTOR / 400;
export const CARD_W = BOARD_PX.width * PX;
const CARD_H = BOARD_PX.height * PX;
const FRAME = 0.12;
export const PANEL_Y = 4.1;
const BOARD_GEO = {
  column: new CylinderGeometry(0.13, 0.15, PANEL_Y, 20),
  plate: new BoxGeometry(0.55, 0.05, 0.55),
  plinth: new CylinderGeometry(0.42, 0.5, 0.36, 8),
};
/** Bezel bars [width, height, x, y] around the screen (brushed aluminium). */
const BEZEL: [number, number, number, number][] = [
  [CARD_W + FRAME * 2, 0.045, 0, CARD_H / 2 + FRAME - 0.02],
  [CARD_W + FRAME * 2, 0.045, 0, -(CARD_H / 2 + FRAME - 0.02)],
  [0.045, CARD_H + FRAME * 2, CARD_W / 2 + FRAME - 0.02, 0],
  [0.045, CARD_H + FRAME * 2, -(CARD_W / 2 + FRAME - 0.02), 0],
];
const boardLedMaterial = new MeshStandardMaterial({ color: "#fffaf0", emissive: "#fff3e0", emissiveIntensity: 1.6 });

/** Keeps the DOM card mounted long enough to play its close animation. */
function usePresence(visible: boolean, exitMs = 750) {
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => (raf2 = requestAnimationFrame(() => setShown(true))));
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(t);
  }, [visible, exitMs]);
  return { mounted, shown };
}

function FeatureBoard({ feature, index }: { feature: Feature; index: number }) {
  const placement = BOARD_PLACEMENTS[feature.id];
  const lift = useRef<Group>(null);
  const face = useRef<HTMLDivElement>(null);
  const visible = useJourney((s) => s.visibleBoards.split(",").includes(feature.id));
  const presenting = useJourney((s) => s.feature === feature.id && s.featurePhase !== "exit");
  const isFeature = useJourney((s) => s.feature === feature.id);
  const reduced = useJourney((s) => s.reducedMotion);
  const { mounted, shown } = usePresence(visible || isFeature);
  const [keepCard, setKeepCard] = useState(false);
  const warmedCard = useRef(false);
  const frontSide = useRef<boolean | null>(null);

  // Board face texture: prepared before the board starts rising, released after it has been passed.
  const [prepared, setPrepared] = useState(false);
  const preparedRef = useRef(false);
  const faceTexture = useMemo(() => (prepared ? createBoardFace(feature, index, FEATURES.length) : null), [prepared, feature, index]);
  const faceMaterial = useMemo(
    () =>
      faceTexture
        ? new MeshStandardMaterial({ map: faceTexture, emissiveMap: faceTexture, emissive: "#ffffff", emissiveIntensity: 0.55, roughness: 0.3, metalness: 0 })
        : null,
    [faceTexture],
  );
  // Upload the prepared face to the GPU right away (one small task), long before the board rises.
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    if (faceTexture) gl.initTexture(faceTexture);
  }, [gl, faceTexture]);
  useEffect(
    () => () => {
      faceTexture?.dispose();
      faceMaterial?.dispose();
    },
    [faceTexture, faceMaterial],
  );

  // The structure rises out of the ground just before its card appears.
  useFrame(({ camera }) => {
    // Hide the DOM card when the camera is behind the board (CSS3D would show it mirrored).
    if (face.current) {
      const front =
        (camera.position.x - placement.position.x) * placement.normal.x + (camera.position.z - placement.position.z) * placement.normal.z > 0;
      if (front !== frontSide.current) {
        face.current.style.visibility = front ? "visible" : "hidden";
        frontSide.current = front;
      }
    }
    const start = feature.t - BOARD_LEAD;
    const p = journey.progress;
    const snapshot = journey.getSnapshot();
    const target = journey.destination;
    const near = p > start - 0.075 && p < feature.t + BOARD_TRAIL + 0.06;
    const want = snapshot.feature === feature.id || target === feature.id || near;
    // Prepare the selected stop while driving. The detached-from-view card retains its decoded UI
    // on revisits; only the local window of in-world face textures consumes GPU space.
    if (!warmedCard.current && snapshot.started && (target === feature.id || (!target && (mounted || near)))) {
      warmedCard.current = true;
      setKeepCard(true);
    }
    if (want !== preparedRef.current) {
      preparedRef.current = want;
      setPrepared(want);
    }
    if (!lift.current) return;
    const reduced = journey.getSnapshot().reducedMotion;
    const r = reduced ? 1 : MathUtils.smoothstep(journey.progress, start - 0.04, start - 0.004);
    lift.current.position.y = (1 - r) * -(PANEL_Y + CARD_H);
    lift.current.visible = r > 0.001;
  });

  return (
    <group position={placement.position} rotation-y={placement.rotationY}>
      <group ref={lift} visible={index === 0}>
        {/* Premium mounted display: round steel columns on chamfered concrete plinths. */}
        {[-CARD_W * 0.28, CARD_W * 0.28].map((x) => (
          <group key={x} position={[x, 0, -0.34]}>
            <mesh position={[0, PANEL_Y / 2, 0]} geometry={BOARD_GEO.column} material={steelMaterial} castShadow />
            <mesh position={[0, 0.06, 0]} geometry={BOARD_GEO.plate} material={graphiteMaterial} castShadow />
            <mesh position={[0, -0.12, 0]} geometry={BOARD_GEO.plinth} material={concreteMaterial} receiveShadow castShadow />
          </group>
        ))}
        {/* Slim anodised cabinet with a brushed-aluminium bezel; rear vent slats for the service side. */}
        <RoundedBox
          args={[CARD_W + FRAME * 2, CARD_H + FRAME * 2, 0.26]}
          radius={0.05}
          smoothness={3}
          position={[0, PANEL_Y, -0.15]}
          material={graphiteMaterial}
          castShadow
          receiveShadow
        />
        {BEZEL.map(([w, h, x, y], i) => (
          <mesh key={i} position={[x, PANEL_Y + y, -0.01]} material={aluminiumMaterial}>
            <boxGeometry args={[w, h, 0.03]} />
          </mesh>
        ))}
        <mesh position={[0, PANEL_Y, -0.015]} material={screenMaterial}>
          <planeGeometry args={[CARD_W + 0.05, CARD_H + 0.05]} />
        </mesh>
        {/* Content is on the display before the board rises; the DOM card fades in exactly on top. */}
        {faceMaterial && (
          <mesh position={[0, PANEL_Y, -0.006]} material={faceMaterial}>
            <planeGeometry args={[CARD_W, CARD_H]} />
          </mesh>
        )}
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[0, PANEL_Y - CARD_H * 0.36 + i * CARD_H * 0.12, -0.29]} material={steelMaterial}>
            <boxGeometry args={[CARD_W * 0.82, 0.035, 0.03]} />
          </mesh>
        ))}
        {/* Overhanging LED light bar washing the display face. */}
        <mesh position={[0, PANEL_Y + CARD_H / 2 + FRAME + 0.07, 0.16]} material={graphiteMaterial} castShadow>
          <boxGeometry args={[CARD_W * 0.92, 0.09, 0.42]} />
        </mesh>
        <mesh position={[0, PANEL_Y + CARD_H / 2 + FRAME + 0.024, 0.3]} rotation-x={Math.PI / 2} material={boardLedMaterial}>
          <planeGeometry args={[CARD_W * 0.88, 0.05]} />
        </mesh>
        {(keepCard || mounted || isFeature) && (
          <Html transform distanceFactor={DISTANCE_FACTOR} position={[0, PANEL_Y, 0.002]} zIndexRange={[20, 0]} style={{ display: mounted || isFeature ? "block" : "none" }}>
            {/* data-board-card: the portal reads this element's projected screen rect to expand from it. */}
            <div ref={face} data-board-card={feature.id}>
              <BoardCard feature={feature} shown={shown} presenting={presenting} reduced={reduced} prepare={keepCard || isFeature} onActivate={() => journey.focusBoard(feature.id)} />
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

export default function FeatureBoards() {
  return (
    <>
      {FEATURES.map((f, i) => (
        <FeatureBoard key={f.id} feature={f} index={i} />
      ))}
    </>
  );
}
