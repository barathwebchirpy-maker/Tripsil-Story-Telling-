"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Group, PCFShadowMap } from "three";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { ASSETS } from "@/assets";
import JourneyDriver from "./JourneyDriver";
import Atmosphere from "./Atmosphere";
import Road from "./Road";
import Landscape from "./Landscape";
import CafeScenery, { CafeLight } from "./CafeScenery";
import FeatureBoards from "./FeatureBoards";
import Car, { vehicleSpec } from "./Car";
import CameraRig from "./CameraRig";
import FocusBlur from "./FocusBlur";
import { QualityContext, preferredQuality, lowerQuality, type Quality } from "./quality";
import BenchmarkVegetation from "./BenchmarkVegetation";
import { compileVisible, uploadTextures, warmPrograms } from "./warm";
import { markJourney } from "@/journey/diagnostics";
import { MOBILE } from "./device";
import RenderGuard from "./RenderGuard";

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
  const ready = useJourney((s) => s.live);
  const started = useJourney((s) => s.started);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (on || !ready) return;
    if (started) return setOn(true);
    // A prepared vehicle can precede the first presented frame by hundreds of milliseconds.
    // Keep distant scenery out of that critical window, including the poster handoff.
    let idle = 0;
    const timer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(() => setOn(true), { timeout: 1800 });
      else setOn(true);
    }, 1800);
    return () => { clearTimeout(timer); if (idle) window.cancelIdleCallback(idle); };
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
function AdaptiveDpr({ quality, change }: { quality: Quality; change: (quality: Quality) => void }) {
  const setDpr = useThree((s) => s.setDpr);
  const gl = useThree(s => s.gl);
  const sample = useRef({ factor: quality === "medium" ? 0.6 : 1, frames: 0, slow: 0, fast: 0, seconds: 0, fastWindows: 0, cooldown: 0, dpr: 0 }).current;
  useFrame((_, dt) => {
    const target = targetDpr(quality, sample.factor);
    if (sample.dpr !== target) { setDpr(target); sample.dpr = target; }
    if (!journey.getSnapshot().live || document.hidden || dt <= 0 || dt > 0.35) return;
    sample.cooldown = Math.max(0, sample.cooldown - dt);
    sample.frames++;
    sample.seconds += dt;
    if (dt > 1/33) sample.slow++;
    if (dt < 1/53) sample.fast++;
    if (sample.seconds < 2.5 || sample.frames < 24) return;
    const slow = sample.slow / sample.frames > 0.55;
    sample.fastWindows = sample.fast / sample.frames > 0.9 ? sample.fastWindows + 1 : 0;
    sample.frames = sample.seconds = sample.fast = sample.slow = 0;
    const s = journey.getSnapshot();
    if (sample.cooldown || (s.feature && s.featurePhase !== "hold") || journey.destination) return;
    if (slow) {
      if (sample.factor > 0) sample.factor = Math.max(0, sample.factor - 0.35);
      else if (quality !== "low") { change(lowerQuality(quality)); sample.factor = 0.35; }
      sample.cooldown = 3;
    } else if (sample.fastWindows >= 3) {
      if (sample.factor < 1) sample.factor = Math.min(1, sample.factor + 0.2);
      else if (quality !== preferredQuality(gl.getContext())) change(quality === "low" ? "medium" : "high");
      sample.fastWindows = 0;
      sample.cooldown = 6;
    }
  }, -2);
  return null;
}

/**
 * Shader warm-up: the render loop is held while three.js compiles every material in the mounted scene
 * asynchronously (renderer.compileAsync — KHR_parallel_shader_compile where available), instead of
 * compiling them synchronously inside the first frames and blocking the main thread for seconds.
 * The matching preview still covers the canvas meanwhile, so nothing blank is ever shown.
 */
function ShaderWarmup({ onWarm }: { onWarm: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let alive = true;
    const isAlive = () => alive;
    const t0 = performance.now();
    (async () => {
      try {
        // The scene is drawn into the post-processing buffer, not the screen: three picks different shader
        // variants for render targets (no tone mapping, linear output). Compile under the same condition,
        // otherwise every real program is new on the first frame (measured: 2 s stall).
        markJourney("shaders-begin");
        await compileVisible(gl, scene, camera, scene, isAlive);
        await warmPrograms(gl, isAlive);
      } catch {
        /* fall back to on-demand compilation */
      }
      if (!alive) return;
      performance.measure("scene-compile", { start: t0, end: performance.now() });
      // Upload textures to the GPU one per task (instead of all inside the first frame).
      const t1 = performance.now();
      await uploadTextures(gl, scene, isAlive);
      if (!alive) return;
      performance.measure("texture-upload", { start: t1, end: performance.now() });
      onWarm();
    })();
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, onWarm]);
  const frames = useRef(0);
  useFrame(() => {
    const s = journey.getSnapshot();
    if (!s.live && s.ready && ++frames.current >= 2) {
      journey.markLive();
      markJourney("hero-ready");
    }
  });
  return null;
}

/** Mounts late scenery hidden, compiles its shaders asynchronously, then reveals it (no long frame). */
function WarmMount({ children }: { children: React.ReactNode }) {
  const group = useRef<Group>(null);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    let alive = true;
    g.visible = false;
    // compileAsync walks visible objects: compile a visible proxy root of the hidden group's children.
    const proxy = new Group();
    proxy.children = g.children;
    compileVisible(gl, proxy, camera, scene, () => alive)
      .then(() => warmPrograms(gl, () => alive))
      .catch(() => {})
      .finally(() => {
        if (alive && group.current) group.current.visible = true;
      });
    return () => {
      alive = false;
    };
  }, [gl, scene, camera]);
  return <group ref={group}>{children}</group>;
}

export default function Scene() {
  const [quality, setQuality] = useState<Quality>(() => preferredQuality());
  const [startDpr] = useState(() => targetDpr(quality, quality === "medium" ? 0.6 : 1));
  const deferred = useDeferredScenery();
  // Render loop is held from the very first frame until shaders are compiled (see ShaderWarmup);
  // React state so a later Canvas re-render can never re-freeze it.
  const [frameloop, setFrameloop] = useState<"never" | "always">("never");
  const onWarm = useCallback(() => setFrameloop("always"), []);
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={startDpr}
      frameloop={frameloop}
      camera={{ fov: 40, near: 0.3, far: 3000, position: [6, 2, 8] }}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      // With a GLB vehicle the Car marks the journey ready once the model is prepared (see Car.tsx).
      onCreated={({ gl }) => {
        setQuality(preferredQuality(gl.getContext()));
        performance.mark("canvas-created");
        // Synchronous link-status queries (three's shader error checks) defeat parallel shader compilation:
        // measured 0.8 s of main-thread stalls. Development builds keep them for diagnostics.
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production" || new URLSearchParams(window.location.search).has("shaderchecks");
        if (!vehicleSpec()) journey.markReady();
      }}
      style={{ touchAction: "none" }}
    >
      <AdaptiveDpr quality={quality} change={setQuality} />
      <QualityContext.Provider value={quality}>
        {/* Driver first: every other frame callback reads the values it updates. */}
        <JourneyDriver />
        <Atmosphere />
        <CafeLight />
        <Road />
        <Landscape />
        {deferred && (
          <WarmMount>
            <CafeScenery />
          </WarmMount>
        )}
        <BenchmarkVegetation />
        <FeatureBoards />
        <Car />
        <CameraRig />
        <FocusBlur />
        <RenderGuard />
        {DEBUG && <DebugStats />}
        {ASSETS.hdri ? (
          // CC0 HDRI image-based lighting + reflections (not shown as background: the sky shader matches it).
          <Environment files={MOBILE && ASSETS.hdri.dayLite ? ASSETS.hdri.dayLite : ASSETS.hdri.day} environmentIntensity={0.8} />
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
        <ShaderWarmup onWarm={onWarm} />
      </QualityContext.Provider>
    </Canvas>
  );
}
