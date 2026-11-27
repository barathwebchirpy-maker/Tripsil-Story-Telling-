"use client";

import { useLayoutEffect, useMemo } from "react";
import { useThree, type RootState } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
// three-stdlib loaders: the same classes drei's useGLTF instantiates.
import { KTX2Loader, type GLTFLoader } from "three-stdlib";
import { Mesh, type Material, type Object3D } from "three";

/** Self-hosted decoders (copied from three/examples/jsm/libs) — no runtime requests to third-party CDNs. */
export const DRACO_PATH = "/decoders/draco/";
const BASIS_PATH = "/decoders/basis/";

let ktx2: KTX2Loader | null = null;
function ktx2For(gl: RootState["gl"]) {
  if (!ktx2) ktx2 = new KTX2Loader().setTranscoderPath(BASIS_PATH).detectSupport(gl);
  return ktx2;
}

/** useGLTF with local Draco, Meshopt (bundled) and KTX2/Basis support. */
export function useAssetGLTF(url: string) {
  const gl = useThree((s) => s.gl);
  return useGLTF(url, DRACO_PATH, true, (loader: GLTFLoader) => {
    loader.setKTX2Loader(ktx2For(gl));
  });
}

interface Props {
  url: string;
  scale?: number;
  /** Mesh names whose material is replaced. */
  overrides?: { names: string[]; material: Material };
  /** Receives the cloned scene once mounted. */
  onReady?: (root: Object3D) => void;
}

/**
 * Generic GLB slot (café, props). Enables shadows; procedural placeholders render while it loads.
 * Vehicles go through the dedicated pipeline in vehicle.ts instead.
 */
export default function GltfModel({ url, scale = 1, overrides, onReady }: Props) {
  const { scene } = useAssetGLTF(url);
  const model = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((o) => {
      if ((o as Mesh).isMesh) {
        const m = o as Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        if (overrides?.names.includes(m.name)) m.material = overrides.material;
      }
    });
    return root;
  }, [scene, overrides]);

  useLayoutEffect(() => {
    onReady?.(model);
  }, [model, onReady]);

  return <primitive object={model} scale={scale} />;
}
