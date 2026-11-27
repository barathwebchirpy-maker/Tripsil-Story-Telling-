"use client";

import { useLayoutEffect, useRef } from "react";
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
}

/** Static instanced mesh from a list of transforms. */
export default function Instanced({ geometry, material, items, castShadow, receiveShadow, depthMaterial }: Props) {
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
