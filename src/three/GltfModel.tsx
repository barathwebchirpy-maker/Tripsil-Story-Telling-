"use client";

import { useLayoutEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Mesh, type Material, type Object3D } from "three";

interface Props {
  url: string;
  scale?: number;
  /** Mesh names whose material is replaced (e.g. car body paint → brand blue). */
  overrides?: { names: string[]; material: Material };
  /** Receives the cloned scene once mounted (e.g. to find wheel nodes). */
  onReady?: (root: Object3D) => void;
}

/**
 * Loads a GLB/glTF (Draco/Meshopt supported by drei's loader) and enables shadows.
 * Used by the asset slots in src/assets.ts; procedural placeholders render while it loads.
 */
export default function GltfModel({ url, scale = 1, overrides, onReady }: Props) {
  const { scene } = useGLTF(url);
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
