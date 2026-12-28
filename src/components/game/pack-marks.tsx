import type { CSSProperties, ReactNode } from "react"

const GOLD = "linear-gradient(160deg, #fff3c4 8%, #fbbf24 45%, #f59e0b 60%, #d9580b 95%)"
const VIOLET = "linear-gradient(160deg, #ede0ff 8%, #a78bfa 45%, #6d28d9 95%)"
const LETTERS: CSSProperties = { fontFamily: "var(--font-zaki)", lineHeight: 0.76, whiteSpace: "nowrap" }
/** Pack IDs are two letters, a dash and two numbers, like HH-01. A longer one gets smaller letters. */
const ID_LENGTH = 5

/** A leaning tab with soft corners. Only the shape leans, so the letters stay straight. */
function Tab({ children, color, fill, style }: { children: ReactNode, color: string, fill: string, style: CSSProperties }) {
  return (
    <span className={"relative"} style={{ padding: "2.7cqw 3.8cqw", filter: "drop-shadow(0 0.8cqw 1.2cqw rgba(0,0,0,0.45))", ...style }}>
      <span
        className={"absolute inset-0"}
        style={{ background: fill, borderRadius: "2.8cqw", transform: "skewX(-16deg)", boxShadow: "inset 0 0.45cqw 0 rgba(255,255,255,0.6), inset 0 -0.5cqw 0 rgba(0,0,0,0.12)" }}
      />

      <span className={"relative block"} style={{ ...LETTERS, fontSize: "9.5cqw", color }}>{children}</span>
    </span>
  )
}

interface PackMarksProps {
  code:  string
  /** Cards in the pack's pool. */
  total: number
  /** Cards in one opening. */
  each:  number
}

/** The pack ID and the two numbers printed on the art, in our own letters. Fills the art. */
export function PackMarks({ code, total, each }: PackMarksProps) {
  return (
    <div className={"pointer-events-none absolute inset-0 z-10 overflow-hidden"}>
      <div
        className={"absolute border-l border-t border-white"}
        style={{ top: "4.5cqw", left: "4.5cqw", borderWidth: "0.6cqw 0 0 0.6cqw", borderTopLeftRadius: "3.4cqw", padding: "3.2cqw 0 0 3.2cqw", filter: "drop-shadow(0 0.4cqw 0.8cqw rgba(0,0,0,0.7))" }}
      >
        <span
          className={"block"}
          style={{ ...LETTERS, fontSize: `${11 * Math.min(1, ID_LENGTH / code.length)}cqw`, color: "rgba(12,8,18,0.72)", WebkitTextStroke: "0.45cqw #fff" }}
        >
          {code}
        </span>
      </div>

      {/* The gold tab starts outside the art, so it comes in from the edge. */}
      <div className={"absolute left-0 flex items-center"} style={{ bottom: "11cqw" }}>
        <Tab color={"#17101f"} fill={GOLD} style={{ marginLeft: "-4cqw", paddingLeft: "8.6cqw", zIndex: 1 }}>{`${total}T`}</Tab>
        <Tab color={"#fff"} fill={VIOLET} style={{ marginLeft: "1cqw" }}>{`${each}C`}</Tab>
      </div>
    </div>
  )
}
