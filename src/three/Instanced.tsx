"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { BufferGeometry, Color, InstancedMesh, Material, Object3D } from "three";

export interface InstanceTransform {
  position: [number, number, number];
  rotationY?: number;
  /** Small lean (radians) around X, for natural variation. */
  tilt?: number;
  scale: [number, number, number];
  /** Per-instance tint multiplied with the material colour. */
  color?: Color;
}

interface Props {
  geometry: BufferGeometry;
  material: Material;
  items: InstanceTransform[];
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Alpha-tested depth material so shadows follow cut-out foliage. */
  depthMaterial?: Material;
  /** Spatial chunk size in metres (0 = single mesh). */
  chunk?: number;
}

/**
 * Off-screen culling: instances are split into spatial chunks (default 140 m cells), each its own
 * InstancedMesh with a tight bounding sphere, so three.js frustum-culls whole chunks that are behind
 * or beside the camera instead of running the vertex shader for every plant on the route.
 */
export default function Instanced({ chunk = 140, ...props }: Props) {
  const chunks = useMemo(() => {
    if (!chunk || props.items.length < 64) return [props.items];
    const cells = new Map<string, InstanceTransform[]>();
    for (const it of props.items) {
      const key = `${Math.floor(it.position[0] / chunk)}|${Math.floor(it.position[2] / chunk)}`;
      (cells.get(key) ?? cells.set(key, []).get(key)!).push(it);
    }
    return [...cells.values()];
  }, [props.items, chunk]);
  return (
    <>
      {chunks.map((items, i) => (
        <InstancedChunk key={i} {...props} items={items} />
      ))}
    </>
  );
}

function InstancedChunk({ geometry, material, items, castShadow, receiveShadow, depthMaterial }: Omit<Props, "chunk">) {
  const ref = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new Object3D();
    items.forEach((it, i) => {
      dummy.position.set(...it.position);
      dummy.rotation.set(it.tilt ?? 0, it.rotationY ?? 0, 0, "YXZ");
      dummy.scale.set(...it.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (it.color) mesh.setColorAt(i, it.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    if (depthMaterial) mesh.customDepthMaterial = depthMaterial;
  }, [items, depthMaterial]);

  return (
    <instancedMesh
      key={items.length}
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}
