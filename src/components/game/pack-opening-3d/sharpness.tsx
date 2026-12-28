"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useRef } from "react"

/** Pixels drawn per pixel of the page, from the best to what every phone can do. */
const STEPS = [ 2, 1.6, 1.3, 1 ]
/** Fewer frames a second than this is not smooth. */
const SMOOTH = 50
const FRAMES = 30
/** Loading and tearing make single long frames, which say nothing about the phone. Many in a row do. */
const HICCUP = 0.12
const HICCUPS = 4

/** Kept for the next pack, so it starts smooth. */
let step = 0

export const sharpness = () => Math.min(STEPS[step], window.devicePixelRatio || 1)

/** Draws less sharp on a phone that cannot keep up, until it can. */
export function Sharpness({ isReady }: { isReady: boolean }) {
  const setDpr = useThree((state) => state.setDpr)
  const seen = useRef({ frames: 0, time: 0 })
  const long = useRef(0)

  useEffect(() => void (seen.current = { frames: 0, time: 0 }), [ isReady ])

  useFrame((_, delta) => {
    if (!isReady || document.hidden) return

    long.current = delta > HICCUP ? long.current + 1 : 0

    if (long.current > 0 && long.current <= HICCUPS) return

    const now = seen.current

    now.frames++
    now.time += delta

    if (now.frames < FRAMES && now.time < 1) return

    const isSlow = now.frames / now.time < SMOOTH

    seen.current = { frames: 0, time: 0 }

    // A screen that is not sharp to begin with skips the steps that change nothing
    if (!isSlow || step === STEPS.length - 1) return

    const before = sharpness()

    while (step < STEPS.length - 1 && sharpness() === before) step++

    setDpr(sharpness())
  })

  return null
}
