"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BackSide, Color, DirectionalLight, FogExp2, HemisphereLight, Mesh, Object3D, ShaderMaterial, Vector3 } from "three";
import { ENVIRONMENTS } from "@/journey/config";
import { journey } from "@/journey/controller";
import { environmentMix, journeyU, sampleFrame } from "./path";
import { useQuality } from "./quality";
import { bulbMaterial, coniferMaterial, foliageMaterial, grassMaterial, lampMaterial, leafMaterial, needleMaterial, terrainMaterial } from "./materials";

const A = ENVIRONMENTS.highway;
const B = ENVIRONMENTS.cafe;
const pair = (a: string, b: string) => [new Color(a), new Color(b)] as const;
const PAL = {
  skyTop: pair(A.skyTop, B.skyTop),
  horizon: pair(A.horizon, B.horizon),
  fog: pair(A.fog, B.fog),
  ground: pair(A.ground, B.ground),
  foliage: pair(A.foliage, B.foliage),
  conifer: pair("#3a4834", "#454a34"),
  leafTint: pair("#c3cfa6", "#d6c895"),
  needleTint: pair("#a3b292", "#b1ad88"),
  grassTint: pair("#bcc792", "#d8c38c"),
  sun: pair(A.sun, B.sun),
  hemiSky: pair(A.hemiSky, B.hemiSky),
  hemiGround: pair(A.hemiGround, B.hemiGround),
};
const SUN_A = new Vector3(...A.sunOffset);
const SUN_B = new Vector3(...B.sunOffset);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const skyVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vWorld;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorld - cameraPosition);
    float h = dir.y;
    vec3 c = mix(uHorizon, uTop, pow(smoothstep(-0.02, 0.6, h), 0.75));
    // Horizon haze band.
    c = mix(c, uHorizon, exp(-max(h, 0.0) * 18.0) * 0.55);

    // Sun disc, glow and broad scattering.
    float s = max(dot(dir, normalize(uSunDir)), 0.0);
    // Crisp disc, restrained halo (no broad glare when the camera faces the low sun).
    c += uSunColor * (pow(s, 1800.0) * 1.2 + pow(s, 96.0) * 0.1 + pow(s, 6.0) * 0.05);

    // Soft high cloud layer.
    if (h > 0.0) {
      vec2 uv = dir.xz / (h + 0.15) * 1.4 + vec2(uTime * 0.006, uTime * 0.002);
      float n = fbm(uv);
      float cloud = smoothstep(0.5, 0.78, n) * smoothstep(0.0, 0.22, h);
      vec3 cloudColor = mix(uHorizon, vec3(1.0), 0.55) + uSunColor * 0.08 * s;
      c = mix(c, cloudColor, cloud * 0.6);
    }
    if (h < 0.0) c = uHorizon;

    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Sky, fog, sun and the highway → café colour blend. */
export default function Atmosphere() {
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const sky = useRef<Mesh>(null);
  const sun = useRef<DirectionalLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const sunTarget = useMemo(() => new Object3D(), []);
  const quality = useQuality();

  const skyMaterial = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new Color() },
          uHorizon: { value: new Color() },
          uSunColor: { value: new Color() },
          uSunDir: { value: new Vector3() },
          uTime: { value: 0 },
        },
      }),
    [],
  );

  const fog = useMemo(() => new FogExp2(A.fog, A.fogDensity), []);
  useEffect(() => {
    scene.fog = fog;
    return () => {
      scene.fog = null;
    };
  }, [scene, fog]);

  const tmp = useMemo(() => ({ pos: new Vector3(), tan: new Vector3(), side: new Vector3(), off: new Vector3() }), []);
  const shadow = useRef({ progress: -1, tick: 0 });

  useFrame((state) => {
    const m = environmentMix(journey.progress);
    const u = skyMaterial.uniforms;
    u.uTop.value.lerpColors(PAL.skyTop[0], PAL.skyTop[1], m);
    u.uHorizon.value.lerpColors(PAL.horizon[0], PAL.horizon[1], m);
    u.uSunColor.value.lerpColors(PAL.sun[0], PAL.sun[1], m);
    u.uTime.value = state.clock.elapsedTime;
    fog.color.lerpColors(PAL.fog[0], PAL.fog[1], m);
    fog.density = lerp(A.fogDensity, B.fogDensity, m);
    terrainMaterial.color.lerpColors(PAL.ground[0], PAL.ground[1], m);
    foliageMaterial.color.lerpColors(PAL.foliage[0], PAL.foliage[1], m);
    coniferMaterial.color.lerpColors(PAL.conifer[0], PAL.conifer[1], m);
    leafMaterial.color.lerpColors(PAL.leafTint[0], PAL.leafTint[1], m);
    needleMaterial.color.lerpColors(PAL.needleTint[0], PAL.needleTint[1], m);
    grassMaterial.color.lerpColors(PAL.grassTint[0], PAL.grassTint[1], m);
    lampMaterial.emissiveIntensity = m * 2.4;
    bulbMaterial.emissiveIntensity = m * 4;

    if (sky.current) sky.current.position.copy(camera.position);

    // Sun follows the car so the shadow camera stays tight around it.
    sampleFrame(journeyU(journey.progress), tmp.pos, tmp.tan, tmp.side);
    tmp.off.lerpVectors(SUN_A, SUN_B, m);
    u.uSunDir.value.copy(tmp.off).normalize();
    if (sun.current) {
      const cache = shadow.current;
      const moved = journey.progress !== cache.progress;
      // The sun follows the vehicle. At rest only the gentle foliage wind changes the shadow.
      sun.current.shadow.autoUpdate = false;
      if (moved || state.clock.elapsedTime - cache.tick >= 0.12 || !sun.current.shadow.map) {
        sun.current.shadow.needsUpdate = true;
        cache.progress = journey.progress;
        cache.tick = state.clock.elapsedTime;
      }
      sun.current.position.copy(tmp.pos).add(tmp.off);
      sunTarget.position.copy(tmp.pos);
      sun.current.target = sunTarget;
      sun.current.color.lerpColors(PAL.sun[0], PAL.sun[1], m);
      sun.current.intensity = lerp(A.sunIntensity, B.sunIntensity, m);
    }
    if (hemi.current) {
      hemi.current.color.lerpColors(PAL.hemiSky[0], PAL.hemiSky[1], m);
      hemi.current.groundColor.lerpColors(PAL.hemiGround[0], PAL.hemiGround[1], m);
      hemi.current.intensity = lerp(A.hemiIntensity, B.hemiIntensity, m);
    }
  });

  return (
    <>
      <mesh ref={sky} material={skyMaterial} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[1400, 48, 24]} />
      </mesh>
      <hemisphereLight ref={hemi} />
      <directionalLight
        key={quality /* recreate the shadow map when its resolution changes */}
        ref={sun}
        castShadow={quality !== "low"}
        shadow-mapSize={quality === "high" ? [2048, 2048] : [1024, 1024]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.05 /* low sun → grazing angles */}
        shadow-radius={4}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-camera-near={1}
        shadow-camera-far={220}
      />
      <primitive object={sunTarget} />
    </>
  );
}
