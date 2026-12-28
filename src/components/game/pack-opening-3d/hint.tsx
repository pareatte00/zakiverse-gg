"use client"

import { Glitter, GLITTER } from "@/components/game/pack-opening-3d/glitter"
import type { PackUniforms } from "@/components/game/pack-opening-3d/materials"
import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { AdditiveBlending, Color, ShaderMaterial } from "three"

const COUNT = 110
/** Where the two sheets of foil part. */
const MOUTH = 0.76
/** How much of it: the big ones stand out. */
const POWER = { rare: 0.45, epic: 0.65, legendary: 1, prismatic: 1 }
const GLOW = { rare: "#5aa6ff", epic: "#ab6bff", legendary: "#ffd990", prismatic: "#ffffff" }

interface HintProps {
  best:     keyof typeof GLITTER
  isStill:  boolean
  uniforms: PackUniforms
}

/** A few sparks out of the torn edge, with a tint for who looks closely: the colour of the best card, mixed for an Eternal. */
export function Hint({ best, isStill, uniforms }: HintProps) {
  const light = useMemo(() => new ShaderMaterial({
    transparent:    true,
    depthWrite:     false,
    blending:       AdditiveBlending,
    uniforms:       { uPeel: uniforms.uPeel, uDir: uniforms.uDir, uGlow: { value: new Color(GLOW[best]) }, uMixed: { value: best === "prismatic" ? 1 : 0 }, uPower: { value: 0 }},
    vertexShader:   "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vAt; uniform float uPeel; uniform float uDir; uniform float uPower; uniform float uMixed; uniform vec3 uGlow;
      void main() {
        float torn = smoothstep(0.1, -0.12, vAt.x * uDir - (uPeel - 0.5));
        float side = smoothstep(0.58, 0.3, abs(vAt.x));
        float rise = exp(-abs(vAt.y) * 11.0) + 0.3 * exp(-abs(vAt.y) * 4.0);
        vec3 mixed = 0.68 + 0.32 * cos(6.2832 * (vAt.x * 0.9 + vec3(0.0, 0.33, 0.67)));
        gl_FragColor = vec4(mix(uGlow, mixed, uMixed), torn * side * rise * smoothstep(0.5, 0.25, abs(vAt.y)) * uPower);
        #include <colorspace_fragment>
      }`,
  }), [ best, uniforms ])
  const glitter = useMemo(() => new Glitter(COUNT), [])
  const colours = useMemo(() => GLITTER[best].map((colour) => new Color(colour)), [ best ])
  const due = useRef(0)

  useFrame(({ gl, size }, delta) => {
    const dt = Math.min(delta, 0.05)
    const peel = Math.min(1, uniforms.uPeel.value)
    const open = uniforms.uOpen.value
    const rise = uniforms.uRise.value

    light.uniforms.uPower.value = (0.16 * peel + 0.36 * open) * POWER[best] * Math.max(0, 1 - rise * 1.6)

    // One or two while it tears, a handful as it opens
    const rate = peel < 0.03 || rise > 0.75 ? 0 : (12 * peel + (open > 0 && open < 1 ? 110 : 12 * open)) * POWER[best]

    due.current += isStill ? 0 : rate * dt

    for (; due.current >= 1; due.current--) {
      const x = (Math.random() * peel - 0.5) * uniforms.uDir.value

      glitter.emit({
        at:     [ x * 0.94, MOUTH - 0.02, (Math.random() - 0.5) * 0.06 ],
        speed:  [ x * 0.5 + (Math.random() - 0.5) * 0.35, (0.35 + Math.random() * 0.75) * (0.6 + 0.7 * open), (Math.random() - 0.25) * 0.6 ],
        life:   0.7 + Math.random() * 0.8,
        size:   0.022 + Math.random() ** 3 * 0.05,
        colour: colours[Math.floor(Math.random() * colours.length)],
      })
    }
    glitter.update(dt, gl, size.height)
  })

  return (
    <>
      <mesh material={light} position-y={MOUTH}>
        <planeGeometry args={[ 1.3, 1 ]} />
      </mesh>

      <points frustumCulled={false} geometry={glitter.geometry} material={glitter.material} renderOrder={2} />
    </>
  )
}
