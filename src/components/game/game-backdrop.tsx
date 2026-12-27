import type { CSSProperties } from "react"

/** Fixed values, so the server and the browser draw the same thing. A negative delay starts a diamond mid-way. */
const DIAMONDS = [
  { left: "8%", size: 22, seconds: 38, delay: -4, drift: 26, color: "#f59e0b" },
  { left: "24%", size: 12, seconds: 30, delay: -19, drift: -18, color: "#22d3ee" },
  { left: "41%", size: 30, seconds: 46, delay: -31, drift: 20, color: "#a855f7" },
  { left: "58%", size: 14, seconds: 33, delay: -9, drift: -24, color: "#f59e0b" },
  { left: "74%", size: 26, seconds: 42, delay: -23, drift: -16, color: "#3b82f6" },
  { left: "90%", size: 16, seconds: 35, delay: -28, drift: -30, color: "#a855f7" },
]

/**
 * Sits still behind the player pages while they scroll: slow pools of light, a
 * foil dot texture and a few drifting diamonds. It gives the glass bars something
 * to blur. Only transforms and opacity move, so it stays cheap on phones.
 */
export function GameBackdrop() {
  return (
    <div aria-hidden className={"game-backdrop pointer-events-none fixed inset-y-0 left-1/2 -z-10 w-full max-w-[480px] -translate-x-1/2 overflow-hidden"}>
      <span className={"game-backdrop-light game-backdrop-light-amber"} />
      <span className={"game-backdrop-light game-backdrop-light-violet"} />
      <span className={"game-backdrop-light game-backdrop-light-teal"} />
      <span className={"game-backdrop-dots"} />

      {DIAMONDS.map((diamond) => (
        <span
          className={"game-backdrop-diamond"}
          key={diamond.left}
          style={{
            left:              diamond.left,
            width:             diamond.size,
            height:            diamond.size,
            color:             diamond.color,
            animationDuration: `${diamond.seconds}s`,
            animationDelay:    `${diamond.delay}s`,
            "--drift":           `${diamond.drift}px`,
          } as CSSProperties}
        />
      ))}
    </div>
  )
}
