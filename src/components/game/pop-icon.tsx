"use client"

import { motion } from "framer-motion"
import Image from "next/image"

/** How the highlight behind the chosen icon moves: quick, and it stops without swinging past. */
export const THUMB_SLIDE = { type: "spring", duration: 0.35, bounce: 0 } as const

interface PopIconProps {
  src:        string
  /** Raise by one to play it again; 0 stays still. */
  play:       number
  className?: string
}

/** A 3D nav icon that lifts a little when its button is tapped. */
export function PopIcon({ src, play, className }: PopIconProps) {
  return (
    <motion.span
      animate={play > 0
        ? { y: [ 0, -3, 0 ], scale: [ 1, 1.06, 1 ] }
        : undefined}
      className={"relative block origin-bottom"}
      key={play}
      transition={{ duration: 0.3, ease: "easeInOut" }}
    >
      <Image priority alt={""} className={className} draggable={false} height={30} src={src} width={30} />
    </motion.span>
  )
}
