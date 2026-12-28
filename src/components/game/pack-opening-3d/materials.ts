import { retry } from "@/components/game/pack-opening-3d/retry"
import type { Rarity } from "@/components/game/game-card"
import { AdditiveBlending, Color, DoubleSide, MeshPhysicalMaterial, ShaderMaterial, type Texture } from "three"

/** The borders of game-card.tsx. That of an Eternal runs around the card and shifts its hue all the time. */
const EDGES: Record<Rarity, string[]> = {
  common:    [ "#57534e", "#57534e" ],
  rare:      [ "#3b82f6", "#3b82f6" ],
  epic:      [ "#a855f7", "#7c3aed", "#c084fc", "#a855f7" ],
  legendary: [ "#ef4444", "#f59e0b", "#fde68a", "#f59e0b", "#ef4444" ],
  prismatic: [ "#c4b5fd", "#f9a8d4", "#a5f3fc", "#ddd6fe", "#fbcfe8", "#99f6e4", "#c4b5fd" ],
}
/** Its glow: close to the card, and further out. */
const GLOWS: Record<Rarity, [ string, string ]> = {
  common:    [ "#57534e", "#57534e" ],
  rare:      [ "#3b82f6", "#3b82f6" ],
  epic:      [ "#a855f7", "#a855f7" ],
  legendary: [ "#f59e0b", "#f59e0b" ],
  prismatic: [ "#22d3ee", "#8b8cf0" ],
}
const RAINBOW = "vec3 rainbow(float t) { return 0.7 + 0.3 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }"

/** Seconds, for everything that shifts by itself. */
export const clock = { value: 0 }

/** A CSS gradient as GLSL. Colours mix as they do in CSS, so they are turned into linear light at the end. */
function gradient(name: string, colours: string[]) {
  const stops = colours.map((colour) => {
    const [ r, g, b ] = [ 1, 3, 5 ].map((at) => (parseInt(colour.slice(at, at + 2), 16) / 255).toFixed(4))

    return `vec3(${r}, ${g}, ${b})`
  })
  const steps = stops.slice(1).map((stop, i) => `c = mix(c, ${stop}, clamp(t * ${(stops.length - 1).toFixed(1)} - ${i.toFixed(1)}, 0.0, 1.0));`)

  return `vec3 ${name}(float t) { vec3 c = ${stops[0]}; ${steps.join(" ")} return c; }`
}
const IRIDESCENT = `
  uniform float uClock;
  ${gradient("pastel", EDGES.prismatic)}
  vec3 toLight(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
  // The same as hue-rotate() in CSS
  vec3 hueTurn(vec3 c, float a) {
    float k = cos(a); float s = sin(a);
    return clamp(vec3(
      dot(c, vec3(0.213 + k * 0.787 - s * 0.213, 0.715 - k * 0.715 - s * 0.715, 0.072 - k * 0.072 + s * 0.928)),
      dot(c, vec3(0.213 - k * 0.213 + s * 0.143, 0.715 + k * 0.285 + s * 0.140, 0.072 - k * 0.072 - s * 0.283)),
      dot(c, vec3(0.213 - k * 0.213 - s * 0.787, 0.715 - k * 0.715 + s * 0.715, 0.072 + k * 0.928 + s * 0.072))), 0.0, 1.0);
  }
  vec3 iridescent(vec2 at) { return hueTurn(pastel(fract(atan(at.x, at.y) / 6.28318 + 1.0)), uClock * 1.5708); }`

/** What the finger does to the pack. Shared by all its materials. */
export interface PackUniforms {
  uPeel: { value: number }
  /** 1 tears from left to right, -1 the other way. */
  uDir:  { value: number }
  /** 0 is the sealed pack, 1 the simulated one. */
  uOpen: { value: number }
  /** How far the cards have come out, 0 to 1. */
  uRise: { value: number }
  uFoil: { value: Texture }
}

/** The simulation of design/pack-3d/source/game_models.py: how the foil gives way while the cards slide out. */
const FOIL_KEYS = 14
const FOIL_SPAN = 0.2

export async function loadFoil() {
  const moves = new Uint8Array(await retry(async () => {
    const response = await fetch("/opening/rise.bin")

    if (!response.ok) throw new Error(`Could not load the foil: ${response.status}`)

    return response.arrayBuffer()
  }))
  const pixels = new Uint8Array(moves.length / 3 * 4)

  for (let i = 0; i < moves.length / 3; i++) pixels.set(moves.subarray(i * 3, i * 3 + 3), i * 4)

  return pixels
}

/** The strip curls away where it is torn, the rest follows the simulation. */
export function foil(map: Texture, part: "Strip" | "Body", uniforms: PackUniforms) {
  const material = new MeshPhysicalMaterial({
    map,
    emissiveMap:        map,
    emissive:           "#ffffff",
    emissiveIntensity:  0.3,
    metalness:          0.5,
    roughness:          0.27,
    clearcoat:          0.7,
    clearcoatRoughness: 0.12,
    iridescence:        0.35,
    side:               DoubleSide,
    // The corners are cut off by the picture
    alphaTest:          0.5,
    alphaToCoverage:    true,
  })
  const bend = part === "Strip"
    ? `
      vec3 bend(vec3 q, inout vec3 n) {
        float edge = uPeel - 0.5;
        float d = edge - q.x * uDir;
        if (d <= 0.0) return q;
        float k = 1.5 + 1.1 * uPeel;
        float a = d * k;
        float nx = n.x * uDir;
        n = vec3((nx * cos(a) + n.z * sin(a)) * uDir, n.y, n.z * cos(a) - nx * sin(a));
        return vec3((edge - sin(a) / k + q.z * sin(a)) * uDir, q.y + 0.32 * d * d + 0.1 * d, (1.0 - cos(a)) / k + q.z * cos(a));
      }`
    : `
      attribute vec2 uv1;
      uniform sampler2D uFoil;
      vec3 key(float block) {
        return (texelFetch(uFoil, ivec2(uv1.x * 100.0, (1.0 - uv1.y) * 128.0 + block * 128.0), 0).xyz * 255.0 - 128.0) / 127.0;
      }
      vec3 bend(vec3 q, inout vec3 n) {
        float at = clamp(uRise, 0.0, 1.0) * ${(FOIL_KEYS - 1).toFixed(1)};
        float a = min(floor(at), ${(FOIL_KEYS - 2).toFixed(1)}) * 2.0;
        float f = at - a * 0.5;
        n = mix(n, normalize(mix(key(a + 1.0), key(a + 3.0), f)), uOpen * 0.5);
        return q + mix(key(a), key(a + 2.0), f) * ${FOIL_SPAN.toFixed(1)} * uOpen;
      }`

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uPeel; uniform float uDir; uniform float uOpen; uniform float uRise;\n${bend}`)
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvec3 bent = bend(position, objectNormal);")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed = bent;")
    // The inside of the foil is plain silver.
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_fragment>", "#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.6, 0.6, 0.68);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance = vec3(0.08);")
  }
  material.customProgramCacheKey = () => `foil-${part}`

  return material
}

/** The border, in the colours it has all over the game, matte. */
export function frame(rarity: Rarity) {
  const material = new MeshPhysicalMaterial({ roughness: 1, specularIntensity: 0 })
  const show = { value: 1 }

  material.userData.show = show

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uShow: show, uClock: clock })
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPlace;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlace = position;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vPlace; uniform float uShow;\n${IRIDESCENT}\n${gradient("edge", EDGES[rarity])}`)
      .replace("#include <emissivemap_fragment>", `
        vec3 paint = toLight(${rarity === "prismatic" ? "iridescent(vPlace.xy)" : "edge(0.5 + (vPlace.x - vPlace.y) / 2.0)"});
        diffuseColor.rgb = mix(vec3(0.2, 0.19, 0.18), paint * 0.15, uShow);
        totalEmissiveRadiance = mix(vec3(0.03), paint * 0.92, uShow);`)
  }
  material.customProgramCacheKey = () => `frame-${rarity}`

  return material
}

/** The printed side of a card, matte. A light can run over the rarest two, and an Eternal can hide under its own colours. */
export function print(map: Texture, rarity: Rarity | null) {
  const material = new MeshPhysicalMaterial({
    map,
    emissiveMap:       map,
    color:             "#4a4a4a",
    emissive:          "#ffffff",
    emissiveIntensity: 0.8,
    roughness:         1,
    specularIntensity: 0,
  })

  if (rarity === "prismatic" || rarity === "legendary") {
    const own = { uSweep: { value: 2 }, uFlow: { value: 0 }, uOpen: { value: 2 }, uCrack: { value: [ 0, 0 ] }}

    Object.assign(material.userData, own)

    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, own, { uClock: clock })
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform float uSweep; uniform float uFlow; uniform float uOpen; uniform vec2 uCrack;
          ${RAINBOW}
          ${IRIDESCENT}
          float grain(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
          float cloud(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + 1.0), f.x), f.y);
          }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          float ray = exp(-pow((vMapUv.x * 0.6 + vMapUv.y * 0.9 - uSweep) * 7.0, 2.0));
          totalEmissiveRadiance += ${rarity === "prismatic" ? "rainbow(vMapUv.y * 1.2)" : "vec3(1.0, 0.86, 0.55)"} * ray * 0.6;
          ${rarity === "prismatic"
            ? `
          if (uOpen < 1.9) {
            // The border covers the card, then breaks open from one spot
            vec2 at = (vMapUv - 0.5) * vec2(0.756, -1.156);
            float mist = cloud(at * 9.0 + uClock * 0.4) * 0.65 + cloud(at * 24.0) * 0.35;
            float inward = min(0.378 - abs(at.x), 0.578 - abs(at.y));
            float flow = smoothstep(0.03, -0.03, inward + mist * 0.14 - uFlow * 0.56);
            float gap = length((at - uCrack) * vec2(1.0, 0.8)) + mist * 0.22 - uOpen * 0.85;
            float opened = smoothstep(0.012, -0.012, gap);
            float rim = exp(-abs(gap) * 26.0) * step(0.001, uOpen);
            float drift = cloud(at * 5.0 + vec2(uClock * 0.5, 3.0));
            vec3 foil = toLight(pastel(fract(at.x * 1.1 - at.y * 0.8 + drift * 0.5 + uClock * 0.3))) * (0.72 + 0.3 * drift);
            // Not even a shadow of the picture shows through
            diffuseColor.rgb *= opened;
            totalEmissiveRadiance = mix(foil * flow, totalEmissiveRadiance, opened) + vec3(1.0, 0.97, 1.0) * rim * 0.9;
          }`
            : ""}`)
    }
    material.customProgramCacheKey = () => `print-${rarity}`
  }

  return material
}

/** The soft light around a card, on both sides, in the colour of its rarity. Off until it is the card in front, so it gives nothing away. */
export function glow(rarity: Rarity) {
  return new ShaderMaterial({
    side:           DoubleSide,
    transparent:    true,
    depthWrite:     false,
    blending:       AdditiveBlending,
    uniforms:       { uColour: { value: new Color(GLOWS[rarity][0]) }, uOuter: { value: new Color(GLOWS[rarity][1]) }, uPower: { value: 0 }},
    vertexShader:   "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vAt; uniform vec3 uColour; uniform vec3 uOuter; uniform float uPower;
      void main() {
        vec2 q = abs(vAt) - vec2(0.34, 0.54);
        float d = length(max(q, 0.0)) - 0.06;
        gl_FragColor = vec4(mix(uColour, uOuter, smoothstep(0.0, 0.11, d)), uPower * exp(-max(d, 0.0) * 14.0) * smoothstep(0.24, 0.1, d) * (gl_FrontFacing ? 1.0 : smoothstep(-0.005, 0.005, d)));
        #include <colorspace_fragment>
      }`,
  })
}
