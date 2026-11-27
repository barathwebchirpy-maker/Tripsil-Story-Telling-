import type { Material, Mesh, Object3D, Texture, WebGLRenderer } from "three";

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
  const programs = (gl.info.programs ?? []) as unknown as { getUniforms: () => unknown; getAttributes: () => unknown }[];
  let slice = performance.now();
  for (const p of programs) {
    if (!isAlive()) return;
    p.getUniforms();
    p.getAttributes();
    if (performance.now() - slice > 40) {
      await yieldToBrowser();
      slice = performance.now();
    }
  }
}

export const yieldToBrowser = () => new Promise<void>((r) => setTimeout(r, 0));

/** Uploads every loaded texture under `root` to the GPU, one per task (instead of inside a frame). */
export async function uploadTextures(gl: WebGLRenderer, root: Object3D, isAlive: () => boolean = () => true) {
  const seen = new Set<string>();
  const list: Texture[] = [];
  root.traverse((o) => {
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
  for (const t of list) {
    if (!isAlive()) return;
    gl.initTexture(t);
    await yieldToBrowser();
  }
}
