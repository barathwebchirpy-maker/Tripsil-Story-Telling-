import { Group, HalfFloatType, WebGLRenderTarget, type Camera, type Material, type Mesh, type Object3D, type Scene, type Texture, type WebGLRenderer } from "three";

/** One representative per mesh/material layout. compileAsync itself calls compile; doing both
 * for every mesh traverses the full lighting tree hundreds of times. Restore the render target
 * before yielding so a concurrent vehicle warm-up or a real frame cannot inherit it. */
export async function compileVisible(gl: WebGLRenderer, root: Object3D, camera: Camera, scene: Scene, alive: () => boolean) {
  const unique = new Map<string, Mesh>();
  root.traverseVisible(o => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const material = Array.isArray(m.material) ? m.material.map(v => v.id).join(",") : m.material.id;
    const key = [material, m.type, "isInstancedMesh" in m, !!("instanceColor" in m && m.instanceColor), Object.keys(m.geometry.attributes).join(","), m.receiveShadow].join("|");
    if (!unique.has(key)) unique.set(key, m);
  });
  const meshes = [...unique.values()];
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  try {
    const pending = [];
    for (let i = 0; i < meshes.length && alive(); i += 12) {
      const batch = new Group();
      batch.children = meshes.slice(i, i + 12);
      const previous = gl.getRenderTarget();
      gl.setRenderTarget(target);
      try { pending.push(gl.compileAsync(batch, camera, scene)); }
      finally { gl.setRenderTarget(previous); }
      if (i + 12 < meshes.length) await yieldToBrowser();
    }
    await Promise.all(pending);
  } finally { target.dispose(); }
}

/**
 * Pre-reads every compiled program's uniform/attribute tables in small, yielding chunks.
 *
 * three.js builds a program's uniform table lazily on its first use (inside the first frame that
 * draws it) via hundreds of synchronous getActiveUniform/getUniformLocation calls to the GPU process.
 * Measured on Intel UHD: ~3.4 s of main-thread stalls across ~90 programs. Doing it here, ~40 ms at a
 * time between yields, keeps the page responsive (hero title animation stays smooth) and leaves the
 * first real frame cheap. Call after compileAsync() has resolved (programs linked → no link wait).
 */
export async function warmPrograms(gl: WebGLRenderer, isAlive: () => boolean = () => true) {
  const programs = (gl.info.programs ?? []) as unknown as { isReady: () => boolean; getUniforms: () => unknown; getAttributes: () => unknown }[];
  let slice = performance.now();
  for (const p of programs) {
    if (!isAlive()) return;
    // The vehicle and surrounding scene link concurrently. Querying an unrelated, still-linking
    // program synchronously here would defeat KHR_parallel_shader_compile.
    if (!p.isReady()) continue;
    p.getUniforms();
    p.getAttributes();
    if (performance.now() - slice > 10) {
      await yieldToBrowser();
      slice = performance.now();
    }
  }
}

export const yieldToBrowser = () => {
  const scheduler = (globalThis as { scheduler?: { yield(): Promise<void> } }).scheduler;
  return scheduler?.yield() ?? new Promise<void>((r) => setTimeout(r, 0));
};

/** Uploads every loaded texture under `root` to the GPU, one per task (instead of inside a frame). */
export async function uploadTextures(gl: WebGLRenderer, root: Object3D, isAlive: () => boolean = () => true) {
  const seen = new Set<string>();
  const list: Texture[] = [];
  root.traverseVisible((o) => {
    const mats = (o as Mesh).material ? ([] as Material[]).concat((o as Mesh).material as Material | Material[]) : [];
    for (const m of mats)
      for (const v of Object.values(m)) {
        const t = v as Texture | null;
        if (t && t.isTexture && !seen.has(t.uuid) && t.image && (t.image as { width?: number }).width) {
          seen.add(t.uuid);
          list.push(t);
        }
      }
  });
  let slice = performance.now();
  for (const t of list) {
    if (!isAlive()) return;
    gl.initTexture(t);
    if (performance.now() - slice > 6) {
      await yieldToBrowser();
      slice = performance.now();
    }
  }
}
