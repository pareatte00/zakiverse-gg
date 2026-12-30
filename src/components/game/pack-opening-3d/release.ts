"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useRef } from "react"
import type { Material, Mesh, Texture, WebGLRenderer } from "three"

/**
 * Three.js has one texture for all its canvases (the table for shiny surfaces), and each canvas that has used it
 * stays tied to it. So no canvas was ever freed: 45 MB for each pack, until an iPhone loaded the page again.
 */
function findSharedTexture(gl: WebGLRenderer, material: Material) {
  const { uniforms } = gl.properties.get(material) as { uniforms?: Record<string, { value: unknown } | undefined> }

  return uniforms?.dfgLUT?.value as Texture | undefined
}

/** Gives the memory of the canvas back right away. Left alone, it waits for the browser to clean up, which can take many packs. */
export function Release() {
  const gl = useThree((state) => state.gl)
  const shared = useRef<Texture | undefined>(undefined)
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined)

  // It is only tied once something has been drawn, and the scene is empty by the time it closes
  useFrame(({ scene }) => {
    if (shared.current) return

    scene.traverse((node) => {
      const { material } = node as Mesh

      if (material && !Array.isArray(material)) shared.current ??= findSharedTexture(gl, material)
    })
  })
  useEffect(() => {
    // React runs effects twice in development
    clearTimeout(closing.current)

    return () => {
      // After everything in the scene has let go of its own part
      closing.current = setTimeout(() => {
        shared.current?.dispose()
        gl.setPixelRatio(1)
        gl.setSize(1, 1, false)
        gl.dispose()
        gl.forceContextLoss()
      })
    }
  }, [ gl ])

  return null
}
