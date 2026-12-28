import { useId } from "react"

// Drawn by design/icon-source/mission_gems.py, clockwise from the top right.
const GEMS = [
  "M53.0 22.9A8.5 8.5 0 0 1 67.6 16.9L82.9 32.6A8.5 8.5 0 0 1 76.8 47.0L61.5 47.0A8.5 8.5 0 0 1 53.0 38.5Z",
  "M53.0 61.5A8.5 8.5 0 0 1 61.5 53.0L76.8 53.0A8.5 8.5 0 0 1 82.9 67.4L67.6 83.1A8.5 8.5 0 0 1 53.0 77.1Z",
  "M47.0 77.1A8.5 8.5 0 0 1 32.4 83.1L17.1 67.4A8.5 8.5 0 0 1 23.2 53.0L38.5 53.0A8.5 8.5 0 0 1 47.0 61.5Z",
  "M47.0 38.5A8.5 8.5 0 0 1 38.5 47.0L23.2 47.0A8.5 8.5 0 0 1 17.1 32.6L32.4 16.9A8.5 8.5 0 0 1 47.0 22.9Z",
]
const COLORS = [ "#fbb424", "#fb7a2c", "#7c5cf6", "#b975fb" ]
const OFF_COLOR = "#57524e"
const DONE_COLOR = "#34d399"
const DEPTH = 5

interface MissionGemsProps {
  /** How many gems are lit. */
  lit:       number
  allDone:   boolean
  className: string
}

/** The logo diamond as four rounded blocks, one for each mission. */
export function MissionGems({ lit, allDone, className }: MissionGemsProps) {
  const id = useId()

  return (
    <svg aria-hidden className={className} viewBox={"8 8 84 89"}>
      <linearGradient id={id} x1={0} x2={0.3} y1={0} y2={1}>
        <stop offset={0} stopColor={"#fff"} stopOpacity={0.5} />
        <stop offset={0.6} stopColor={"#fff"} stopOpacity={0} />
      </linearGradient>

      {GEMS.map((gem, i) => {
        const color = allDone ? DONE_COLOR : i < lit ? COLORS[i] : OFF_COLOR

        return (
          <g key={gem}>
            <path d={gem} fill={`color-mix(in srgb, ${color} 55%, #000)`} transform={`translate(0 ${DEPTH})`} />
            <path className={"transition-[fill] duration-500"} d={gem} fill={color} />
            <path d={gem} fill={`url(#${id})`} />
          </g>
        )
      })}
    </svg>
  )
}
