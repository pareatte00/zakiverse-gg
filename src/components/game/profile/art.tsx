"use client"

/* eslint-disable @next/next/no-img-element */
import { cosmeticArt } from "@/components/game/cosmetic-art"
import type { ArtPayload } from "@/lib/api/db/api.profile"
import { type Cosmetic, cosmeticOf } from "@/lib/cosmetics"
import { cn } from "@/lib/utils"
import { motion, MotionConfig } from "framer-motion"

// Left, top and size in percent of the cover, spread so the picture in the middle stays clear.
const SPOTS = [ [ 6, 44, 15 ], [ 24, 26, 11 ], [ 80, 40, 15 ], [ 66, 24, 10 ], [ 44, 32, 9 ], [ 12, 72, 10 ], [ 84, 74, 11 ] ]
/** For a player who has not chosen one. */
const PLAIN: Pick<Cosmetic, "background" | "icons" | "art"> = { background: "linear-gradient(140deg, #57534e, #1c1917)", icons: [ "/logo.svg" ] }

/** A cover is the image of a pack or card, or one of our own with icons floating over it. */
export function Cover({ cover, moving = false }: { cover: ArtPayload | null, moving?: boolean }) {
  const own = cosmeticOf(cover?.code ?? "") ?? PLAIN

  if (cover?.image) return <img alt={""} className={"h-full w-full object-cover object-[50%_22%]"} draggable={false} loading={moving ? "eager" : "lazy"} src={cover.image} />
  if (own.art) return <img alt={""} className={"h-full w-full object-cover"} draggable={false} src={cosmeticArt(own.art)} />

  return (
    <MotionConfig reducedMotion={"user"}>
      <span className={"relative block h-full w-full overflow-hidden"} style={{ background: own.background }}>
        {SPOTS.map(([ left, top, size ], i) => (
          <motion.img
            alt={""}
            animate={moving ? { y: [ 0, -12, 0 ], rotate: [ 0, i % 2 ? 9 : -9, 0 ] } : undefined}
            className={"absolute max-w-none drop-shadow-[0_4px_6px_rgb(0_0_0/0.45)]"}
            draggable={false}
            key={i}
            src={own.icons[i % own.icons.length]}
            style={{ left: `${left}%`, top: `${top}%`, width: `${size}%` }}
            transition={{ duration: 4 + i * 0.6, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
      </span>
    </MotionConfig>
  )
}

interface PictureProps {
  picture:    ArtPayload | null
  className?: string
  lazy?:      boolean
}

/** The round picture of a player: a card, or one of our own. */
export function Picture({ picture, className, lazy }: PictureProps) {
  if (picture?.image) return <img alt={""} className={cn("rounded-full object-cover object-[50%_12%]", className)} draggable={false} loading={lazy ? "lazy" : undefined} src={picture.image} />

  const own = cosmeticOf(picture?.code ?? "") ?? PLAIN

  if (own.art) return <img alt={""} className={cn("rounded-full object-cover", className)} draggable={false} src={cosmeticArt(own.art)} />

  return (
    <span className={cn("flex items-center justify-center overflow-hidden rounded-full", className)} style={{ background: `${own.background} border-box` }}>
      <img alt={""} className={"w-[64%] max-w-none drop-shadow-[0_3px_4px_rgb(0_0_0/0.45)]"} draggable={false} src={own.icons[0]} />
    </span>
  )
}
