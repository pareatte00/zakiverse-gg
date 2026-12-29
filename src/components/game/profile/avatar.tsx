import { Framed } from "@/components/game/cosmetic-art"
import { Picture } from "@/components/game/profile/art"
import { cosmeticOf } from "@/lib/cosmetics"
import type { PlayerPayload } from "@/lib/api/db/api.profile"
import type { Rarity } from "@/components/game/game-card"
import { EVENTS } from "@/components/game/event-effect"
import { RARITY_COLORS } from "@/lib/const/const.rarity"
import Image from "next/image"

const RINGS: Record<string, string> = {
  common:    "linear-gradient(135deg, #a8a29e, #57534e)",
  rare:      "linear-gradient(135deg, #93c5fd, #2563eb)",
  epic:      "linear-gradient(135deg, #d8b4fe, #7c3aed)",
  legendary: "linear-gradient(135deg, #fde68a, #f59e0b, #ef4444)",
  prismatic: "conic-gradient(#c4b5fd, #f9a8d4, #a5f3fc, #ddd6fe, #fbcfe8, #99f6e4, #c4b5fd)",
}
const isEvent = (frame: string): frame is keyof typeof EVENTS => frame in EVENTS

export const frameIcon = (frame: string) => cosmeticOf(frame)?.icons[0] ?? (isEvent(frame) ? `/event/${frame}.svg` : (RARITY_COLORS[frame as Rarity] ?? RARITY_COLORS.common).icon)

export const frameName = (frame: string) => cosmeticOf(frame)?.name ?? (isEvent(frame) ? EVENTS[frame].label : (RARITY_COLORS[frame as Rarity] ?? RARITY_COLORS.common).name)

/** A player's picture in the frame they picked, with the frame's icon on its corner. */
export function Avatar({ player, size }: { player: Pick<PlayerPayload, "picture" | "frame">, size: number }) {
  const { frame, picture } = player
  const art = cosmeticOf(frame)?.art

  if (art) return (
    <Framed frame={art} size={size}>
      <Picture className={"h-full w-full"} picture={picture} />
    </Framed>
  )

  const ring = cosmeticOf(frame)?.background ?? (isEvent(frame) ? `linear-gradient(135deg, #fff, ${EVENTS[frame].color} 35%, color-mix(in srgb, ${EVENTS[frame].color} 55%, #000))` : RINGS[frame] ?? RINGS.common)
  const icon = size * 0.38

  return (
    <span className={"relative block shrink-0 rounded-full"} style={{ width: size, height: size, padding: size * 0.055, background: ring, boxShadow: "0 6px 16px -4px rgb(0 0 0 / 0.7)" }}>
      <Picture className={"h-full w-full border-2 border-stone-900"} picture={picture} />
      <Image alt={frameName(frame)} className={"absolute max-w-none drop-shadow-[0_2px_3px_rgb(0_0_0/0.7)]"} draggable={false} height={icon} src={frameIcon(frame)} style={{ width: icon, height: icon, right: -size * 0.07, bottom: -size * 0.05 }} width={icon} />
    </span>
  )
}
