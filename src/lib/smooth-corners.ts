type Corner = "topLeft" | "topRight" | "bottomRight" | "bottomLeft"

const ALL: Corner[] = [ "topLeft", "topRight", "bottomRight", "bottomLeft" ]
const EXPONENT = 4
const STEPS = 12
/** A smooth corner has to start this much earlier to look as round as a plain radius. */
const REACH = 1.84

/**
 * A clip-path with iPhone-style corners: the curve eases in instead of starting at once.
 * CSS `corner-shape` does this too, but Safari does not have it, so cards and packs are cut
 * with this. Sizes only need to share one unit; the result is in percent, so it scales.
 */
export function smoothCorners(width: number, height: number, radius: number, corners: Corner[] = ALL) {
  return `polygon(${outline(width, height, radius, corners).join(", ")})`
}

/** Cuts all but an edge of the given width, so a border sits exactly on the same shape. */
export function smoothRing(width: number, height: number, radius: number, edge: number) {
  const outer = outline(width, height, radius, ALL)
  const inner = outline(width, height, radius - edge, ALL, edge)

  return `polygon(evenodd, ${[ ...outer, outer[0], ...inner, inner[0] ].join(", ")})`
}

/** The points of the shape, inset from the sides of its box. */
function outline(boxWidth: number, boxHeight: number, radius: number, corners: Corner[], inset = 0) {
  const width = boxWidth - 2 * inset
  const height = boxHeight - 2 * inset
  const reach = Math.min(radius * REACH, width / 2, height / 2)
  const points: string[] = []

  ALL.forEach((corner, i) => {
    const right = corner === "topRight" || corner === "bottomRight"
    const bottom = corner === "bottomRight" || corner === "bottomLeft"
    const steps = corners.includes(corner) ? STEPS : 0

    for (let step = 0; step <= steps; step++) {
      const angle = steps ? (step / steps) * Math.PI / 2 : 0
      const near = steps ? reach * (1 - Math.sin(angle) ** (2 / EXPONENT)) : 0
      const far = steps ? reach * (1 - Math.max(0, Math.cos(angle)) ** (2 / EXPONENT)) : 0
      // Going clockwise, every other corner is entered from its horizontal side.
      const [ x, y ] = i % 2 === 0 ? [ far, near ] : [ near, far ]

      points.push(`${percent(inset + (right ? width - x : x), boxWidth)} ${percent(inset + (bottom ? height - y : y), boxHeight)}`)
    }
  })

  return points
}

function percent(value: number, total: number) {
  return `${Number((value / total * 100).toFixed(3))}%`
}
