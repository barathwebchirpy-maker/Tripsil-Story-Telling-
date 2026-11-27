"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { PCFShadowMap } from "three";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { ASSETS } from "@/assets";
import JourneyDriver from "./JourneyDriver";
import Atmosphere from "./Atmosphere";
import Road from "./Road";
import Landscape from "./Landscape";
import CafeScenery from "./CafeScenery";
import FeatureBoards from "./FeatureBoards";
import Car, { vehicleSpec } from "./Car";
import CameraRig from "./CameraRig";
import { QualityContext, initialQuality, lowerQuality, type Quality } from "./quality";
import BenchmarkVegetation from "./BenchmarkVegetation";

/**
 * Diagnostics (/?debug only): per-frame renderer totals across all passes, exposed as window.__perf.
 * Runs before the composer renders (priority -1), reads the previous frame's totals, then resets.
 */
function DebugStats() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    const w = window as unknown as { __perf?: unknown; __three?: unknown };
    if (gl.info.autoReset) {
      gl.info.autoReset = false;
      w.__three = { gl, scene, camera };
    }
    w.__perf = { ...gl.info.render, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs?.length ?? 0 };
    gl.info.reset();
  }, -1);
  return null;
}
const DEBUG = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug");

/**
 * Progressive loading: scenery that is far down the route (the café plot) mounts only once the hero
 * is ready and the browser is idle (or the journey starts), so the first screen compiles and uploads less.
 */
function useDeferredScenery() {
  const ready = useJourney((s) => s.ready);
  const started = useJourney((s) => s.started);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (on || !ready) return;
    if (started) return setOn(true);
    const idle = "requestIdleCallback" in window;
    const id = idle ? window.requestIdleCallback(() => setOn(true), { timeout: 2500 }) : window.setTimeout(() => setOn(true), 1200);
    return () => (idle ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, [ready, started, on]);
  return on;
}

/** Cinematic grade: ambient occlusion for grounding, gentle bloom on lights, ACES tone mapping, soft vignette. */
function Effects({ quality }: { quality: Quality }) {
  if (quality === "low") {
    return (
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.32} darkness={0.42} />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer multisampling={quality === "high" ? 4 : 0} enableNormalPass={false}>
      {quality === "high" ? <N8AO aoRadius={2.2} intensity={2.2} distanceFalloff={1} halfRes quality="medium" /> : <></>}
      <Bloom luminanceThreshold={1.6} luminanceSmoothing={0.25} intensity={0.22} mipmapBlur /* only true light sources glow — no glare on paint */ />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.42} />
    </EffectComposer>
  );
}

/** The full-screen real-time journey. Client-only (loaded with ssr: false). */
/**
 * Adaptive resolution: render scale per tier [floor, ceiling] (ceiling also capped by the device DPR).
 * On sustained low FPS the resolution drops first in small steps; a whole tier (effects/shadows)
 * is only given up once resolution is already at its floor. Recovers upward when frames allow.
 */
const DPR_RANGE: Record<Quality, [number, number]> = { high: [0.85, 1.75], medium: [0.75, 1.25], low: [0.65, 1] };
function targetDpr(q: Quality, factor: number) {
  const [lo, hi] = DPR_RANGE[q];
  const top = Math.max(lo, Math.min(hi, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1));
  return Math.round((lo + (top - lo) * factor) * 20) / 20;
}

/**
 * Applies adaptive-resolution changes INSIDE the render loop (right before the frame renders), so the
 * canvas resize and the new frame land in the same browser frame — no one-frame blank canvas flash.
 */
function AdaptiveDpr({ quality, factorRef }: { quality: Quality; factorRef: React.MutableRefObject<number> }) {
  const setDpr = useThree((s) => s.setDpr);
  const current = useRef(0);
  useFrame(() => {
    const target = targetDpr(quality, factorRef.current);
    if (Math.abs(target - current.current) > 0.01) {
      current.current = target;
      setDpr(target);
    }
  }, -2);
  return null;
}

export default function Scene() {
  const [quality, setQuality] = useState<Quality>(initialQuality);
  const deferred = useDeferredScenery();
  const factorRef = useRef(1);
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={targetDpr(quality, 1)}
      camera={{ fov: 40, near: 0.3, far: 3000, position: [6, 2, 8] }}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      // With a GLB vehicle the Car marks the journey ready once the model is prepared (see Car.tsx).
      onCreated={() => {
        performance.mark("canvas-created");
        if (!vehicleSpec()) journey.markReady();
      }}
      style={{ touchAction: "none" }}
    >
      <PerformanceMonitor
        factor={1}
        step={0.25}
        flipflops={6}
        onChange={({ factor: f }) => {
          factorRef.current = f; // applied by <AdaptiveDpr /> inside the frame loop
        }}
        onDecline={() => {
          // Resolution already at the floor → give up a tier, and restart its resolution at the top.
          if (factorRef.current <= 0.01) {
            setQuality(lowerQuality);
            factorRef.current = 1;
          }
        }}
        onFallback={() => setQuality("low")}
      />
      <AdaptiveDpr quality={quality} factorRef={factorRef} />
      <QualityContext.Provider value={quality}>
        {/* Driver first: every other frame callback reads the values it updates. */}
        <JourneyDriver />
        <Atmosphere />
        <Road />
        <Landscape />
        {deferred && <CafeScenery />}
        <BenchmarkVegetation />
        <FeatureBoards />
        <Car />
        <CameraRig />
        {DEBUG && <DebugStats />}
        {ASSETS.hdri ? (
          // CC0 HDRI image-based lighting + reflections (not shown as background: the sky shader matches it).
          <Environment files={ASSETS.hdri.day} environmentIntensity={0.8} />
        ) : (
          // Placeholder: local studio-style reflections built from Lightformers (no downloads).
          <Environment resolution={256} frames={1} environmentIntensity={0.7}>
            <Lightformer form="rect" intensity={2.4} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[14, 8, 1]} />
            <Lightformer form="rect" intensity={1.1} position={[-7, 2, 0]} rotation-y={Math.PI / 2} scale={[12, 1.4, 1]} />
            <Lightformer form="rect" intensity={1.1} position={[7, 2, 0]} rotation-y={-Math.PI / 2} scale={[12, 1.4, 1]} />
            <Lightformer form="rect" color="#cdd8e4" intensity={0.6} position={[0, 1, -9]} scale={[16, 3, 1]} />
            <Lightformer form="ring" color="#ffe2cf" intensity={2} position={[6, 5, 8]} scale={2.5} />
          </Environment>
        )}
        <Effects quality={quality} />
      </QualityContext.Provider>
    </Canvas>
  );
}
