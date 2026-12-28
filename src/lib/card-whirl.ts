/** A spot in the hand: x in card widths and y in card heights, both in percent. */
interface Spot {
  x: number
  y: number
}

/** When each part of the whirl begins, in ms: slide into one stack, spin, deal back out. */
export const WHIRL = { spin: 320, deal: 1320, end: 1670 }

const GATHERED = 280
const OPEN_MS = 240
const CLOSE_MS = 280
// Five cards are 72 degrees apart. Much faster than this and they seem to turn backwards.
const TURNS = 2
const STEP_MS = 10
/** How far the ring reaches, in card widths. */
const RADIUS = 1.35
/** The ring is seen from a little above, in degrees. */
const VIEW = 12
/** How far the whole ring leans over, in degrees. The side it leans to goes round once, like a gyroscope. */
const TILT = 32
const TILT_FROM = 60
const RING_SCALE = 0.74
/** Share of the spin spent speeding up, and again slowing down. */
const RAMP = 0.2
const clamp = (t: number) => Math.min(Math.max(t, 0), 1)
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))

/** 0 to 1: speeds up, holds full speed, slows down. */
function spun(t: number) {
  const c = clamp(t)
  const top = 1 / (1 - RAMP)

  if (c < RAMP) return top * c * c / (2 * RAMP)
  if (c > 1 - RAMP) return 1 - top * (1 - c) ** 2 / (2 * RAMP)

  return top * (c - RAMP / 2)
}

/**
 * One card's way through the whirl, as keyframes: it slides onto a stack in the
 * middle, the stack opens into a ring that races around in 3D and closes again,
 * and the card is dealt to its new place facing the same way as before.
 */
export function whirlKeyframes(rank: number, total: number, from: Spot, to: Spot, width: number, height: number): Keyframe[] {
  const fromMiddle = rank - (total - 1) / 2
  const start = fromMiddle * (360 / total)

  return Array.from({ length: WHIRL.end / STEP_MS + 1 }, (_, step) => {
    const ms = step * STEP_MS
    const gather = smooth(ms / GATHERED) * (1 - smooth((ms - WHIRL.deal) / (WHIRL.end - WHIRL.deal)))
    const open = smooth((ms - WHIRL.spin) / OPEN_MS) * smooth((WHIRL.deal - ms) / CLOSE_MS)
    const spin = 360 * TURNS * spun((ms - WHIRL.spin) / (WHIRL.deal - WHIRL.spin))
    const angle = start * open + spin
    const around = angle * Math.PI / 180
    const radius = width * RADIUS
    const spot = ms < WHIRL.spin ? from : to
    // Stacked cards lie a little apart, or they would look like one.
    const stacked = gather * (1 - open)
    const x = spot.x / 100 * width * (1 - gather) + fromMiddle * 3 * stacked
    const y = spot.y / 100 * height * (1 - gather) - fromMiddle * 3 * stacked
    const z = fromMiddle * 3 * stacked
    const side = TILT_FROM + 360 * clamp((ms - WHIRL.spin) / (WHIRL.deal - WHIRL.spin))
    const ring = `rotateX(${(-VIEW * open).toFixed(1)}deg) rotateY(${side.toFixed(1)}deg) rotateX(${(-TILT * open).toFixed(1)}deg) rotateY(${(-side).toFixed(1)}deg)`
    const onRing = `translate3d(${(Math.sin(around) * radius * open).toFixed(1)}px, 0px, ${(Math.cos(around) * radius * open).toFixed(1)}px) rotateY(${angle.toFixed(1)}deg)`

    return { transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ${ring} ${onRing} scale(${(1 - (1 - RING_SCALE) * open).toFixed(3)})` }
  })
}
