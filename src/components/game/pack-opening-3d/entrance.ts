import type { Rarity } from "@/components/game/game-card"
import { MathUtils } from "three"

const { clamp, lerp, smoothstep } = MathUtils
/** Seconds that a rare card shows itself before it moves, and that its spin takes. */
const HOLD = 0.3
const SPIN = 0.7
/** An Eternal: its colours are in, its picture is out, and its spin starts. */
const COVERED = 0.22
/** Its picture comes out in three steps: to 15%, to 30%, and all of it. */
const FIRST = 0.25
const HELD = 0.6
const BURST = 0.22
const OPENED = COVERED + FIRST + HELD + BURST
const REVEALED = OPENED + 0.13
/** From the end of a spin down to the deck. */
const FALL = 0.14
/** Half of a card's face, as the print measures it. */
const FACE = [ 0.378, 0.578 ]

/** Where an Eternal breaks open, from the middle of the card and up, and how far it has to for 15%, 30% and all of it. */
export interface Crack {
  x:     number
  y:     number
  steps: [ number, number, number ]
}

/** Left, middle and right, at the top and halfway. Never the bottom: the name there stays covered until the burst. */
const SPOTS = [ [ -0.27, 0.42 ], [ 0, 0.42 ], [ 0.27, 0.42 ], [ -0.27, 0.04 ], [ 0, 0.04 ], [ 0.27, 0.04 ] ]

/** One of the spots, at random. */
export function randomCrack(): Crack {
  const [ x, y ] = SPOTS[Math.floor(Math.random() * SPOTS.length)]
  const away: number[] = []

  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 36; j++) away.push(Math.hypot(((i + 0.5) / 12 - 1) * FACE[0] - x, 0.8 * (((j + 0.5) / 18 - 1) * FACE[1] - y)))
  }

  away.sort((a, b) => a - b)

  // The ragged edge takes 0.11 of it, and up to twice that
  const reach = (share: number) => (away[Math.floor(share * away.length)] + 0.11) / 0.85

  return { x, y, steps: [ reach(0.15), reach(0.3), (away[away.length - 1] + 0.26) / 0.85 ] }
}

/** How far an Eternal is open, so many seconds after it starts to: 15% first, holding back until 30%, and then all of it in a burst. */
function opens(seconds: number, [ first, held, all ]: Crack["steps"]) {
  if (seconds <= 0) return 0
  if (seconds < FIRST) return lerp(0.08, first, 1 - (1 - seconds / FIRST) ** 2)
  if (seconds < FIRST + HELD) return lerp(first, held, (seconds - FIRST) / HELD)

  return lerp(held, all, ((seconds - FIRST - HELD) / BURST) ** 1.4)
}

/** Seconds until a card has landed. What it brought shows then. */
const LANDS: Partial<Record<Rarity, number>> = { legendary: HOLD + SPIN + FALL, prismatic: REVEALED + SPIN + FALL }

export const landsAfter = (rarity: Rarity) => LANDS[rarity] ?? 0.15

/** Seconds until its sound starts. The rarest two have theirs made to follow the entrance, up to the slam. */
const SOUNDS: Partial<Record<Rarity, number>> = { legendary: 0, prismatic: COVERED }

export const soundsAfter = (rarity: Rarity) => SOUNDS[rarity] ?? landsAfter(rarity)

const REST = {
  /** Turned around, and leaning back. */
  turn:  0,
  tip:   0,
  /** Closer to the player, and higher. */
  lift:  0,
  y:     0,
  scale: 1,
  isLit: true,
  /** How much light there is around it, and on its picture. */
  glow:  0,
  flash: 0,
  /** Where a light runs over the picture, 0 to 1. */
  sweep: 2,
  /** An Eternal: how far its border has flowed in, and how far it has opened again. */
  flow:  0,
  open:  2,
  /** How hard the deck was hit. */
  hit:   0,
}

export type Pose = typeof REST

/** Where a card is, so many seconds after its turn came. The rarest two wait, spin once and slam down. */
export function entrance(rarity: Rarity, seconds: number, { steps }: Crack): Pose {
  const after = Math.max(0, seconds - landsAfter(rarity))
  const fade = after > 0 ? Math.exp(-after * 3) : 0
  const sweep = after > 0 ? lerp(-0.3, 1.9, clamp(after / 0.7, 0, 1)) : 2
  const part = clamp((seconds - (rarity === "prismatic" ? REVEALED : HOLD)) / SPIN, 0, 1)
  // Fast from the start, and slower and slower until it stops
  const turn = 2 * Math.PI * (1 - (1 - part) ** 2.6)
  const rise = smoothstep(part, 0, 0.2)

  // Only a wave of light around it
  if (rarity === "epic") return { ...REST, glow: 0.7 * fade }

  const lands = landsAfter(rarity)
  const high = after > 0 ? 0 : rise * (1 - smoothstep(seconds, lands - FALL - 0.06, lands) ** 2)
  const slam: Pose = {
    ...REST,
    turn,
    sweep,
    tip:   -0.05 * high,
    lift:  0.25 * high,
    y:     0.02 * high,
    // Pressed flat for a moment
    scale: after > 0 ? 1 - 0.012 * Math.exp(-after * 12) * Math.cos(after * 24) : 1,
    glow:  Math.max(0.5 * high, 1.1 * fade),
    flash: after > 0 ? 0.35 * Math.exp(-after * 8) : 0,
    hit:   after > 0 ? 0.25 * Math.exp(-after * 8) * Math.cos(after * 30) : 0,
  }

  // Slams down on the deck
  if (rarity === "legendary") return slam

  // Its border flows in over the card and breaks open to show the picture, before it spins and slams down too
  if (rarity === "prismatic") {
    const shown = Math.max(0, seconds - OPENED)

    return {
      ...slam,
      scale: slam.scale + Math.exp(-shown * 9) * Math.sin(shown * 18) * 0.04,
      isLit: seconds > COVERED,
      glow:  Math.max(0.3 + 0.35 * smoothstep(seconds, 0, COVERED), slam.glow),
      flow:  smoothstep(seconds, 0, COVERED),
      open:  seconds >= OPENED ? 2 : opens(seconds - COVERED, steps),
    }
  }

  return REST
}
