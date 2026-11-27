import { Vector2, type Material } from "three";

/**
 * Shared wind field for vegetation (one direction, per-instance phase).
 *
 * Displacement is applied in instance/world space AFTER the instance transform, so every
 * plant sways in the same world direction regardless of its random rotation. Weights keep
 * roots and trunks still: grass bends from the base (height²), tree foliage from the crown
 * outward; trunk/bark materials never receive wind. A travelling gust wave varies strength
 * across the meadow. Strength is set to 0 for reduced motion, halved on the low tier.
 */
export const wind = {
  time: { value: 0 },
  strength: { value: 1 },
  direction: { value: new Vector2(0.86, -0.5).normalize() },
};

export type WindMode = "tree" | "branch" | "grass";

const COMMON = /* glsl */ `
  uniform float uWindTime;
  uniform float uWindStrength;
  uniform vec2 uWindDir;
`;

function displacement(mode: WindMode) {
  // `position` is the plant's local (unscaled) vertex; `inst` the instance origin.
  // Tree foliage and branches share one weight so leaves stay attached to their limbs;
  // branches additionally fade to zero at the trunk axis (trunks never move).
  const crown = "smoothstep(2.2, 8.0, position.y) * (0.55 + 0.45 * clamp(length(position.xz) / 3.0, 0.0, 1.0))";
  const weight =
    mode === "grass"
      ? "float w = pow(clamp(position.y / 0.66, 0.0, 1.0), 2.0);"
      : mode === "branch"
        ? `float w = ${crown} * smoothstep(0.35, 1.4, length(position.xz));`
        : `float w = ${crown};`;
  const amp = mode === "grass" ? "0.16" : "0.2";
  const freq = mode === "grass" ? "1.9" : "1.05";
  return /* glsl */ `
    vec3 inst = vec3(0.0);
    #ifdef USE_INSTANCING
      inst = instanceMatrix[3].xyz;
    #endif
    ${weight}
    float phase = dot(inst.xz, vec2(0.37, 0.23));
    // Gust wave travelling along the wind direction.
    float gust = 0.55 + 0.45 * sin(dot(inst.xz, uWindDir) * 0.09 - uWindTime * 0.8);
    float sway = sin(uWindTime * ${freq} + phase) * 0.65 + sin(uWindTime * ${freq} * 2.31 + phase * 1.7) * 0.35;
    vec3 windOffset = vec3(uWindDir.x, 0.0, uWindDir.y) * (sway * 0.7 + 0.45) * gust * ${amp} * w;
    // Small high-frequency leaf/blade flutter.
    ${mode === "branch" ? "" : "windOffset.y += sin(uWindTime * 6.3 + dot(position, vec3(3.1, 1.7, 2.3)) + phase) * 0.02 * w;"}
    windOffset *= uWindStrength;
  `;
}

/** Inject wind into a material (and its matching depth material, so shadows move with the plants). */
export function applyWind(material: Material, mode: WindMode, key: string) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.uniforms.uWindTime = wind.time;
    shader.uniforms.uWindStrength = wind.strength;
    shader.uniforms.uWindDir = wind.direction;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n" + COMMON).replace(
      "#include <project_vertex>",
      /* glsl */ `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      ${displacement(mode)}
      mvPosition.xyz += windOffset;
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;
      `,
    );
  };
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : ""}|wind-${mode}-${key}`;
}
