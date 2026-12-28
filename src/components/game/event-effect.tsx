export type CardEvent = "new_year" | "chinese_new_year" | "valentine" | "songkran" | "halloween" | "loy_krathong" | "christmas"

// The card is 100cqw wide and 150cqw tall, with a 2.5cqw border.
const EVENT_KEYFRAMES = `
@keyframes ev-float {
  0%, 100% { transform: translateY(-0.8cqw); }
  50%      { transform: translateY(0.8cqw); }
}
@keyframes ev-fly {
  0%   { opacity: 0; transform: translate(0, 0) rotate(0deg) scale(0.5); }
  20%  { opacity: 1; }
  50%  { opacity: 0.9; }
  100% { opacity: 0; transform: translate(var(--ev-x), var(--ev-y)) rotate(var(--ev-turn)) scale(0.8); }
}
@media (prefers-reduced-motion: reduce) {
  .ev-layer, .ev-layer * { animation-play-state: paused !important; }
}
`

// Same numbers on the server and in the browser, or hydration fails.
function spread(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453

  return Number((value - Math.floor(value)).toFixed(3))
}

type Shape = (props: { index: number }) => React.ReactNode

const CONFETTI = [ "#fcd34d", "#f9a8d4", "#67e8f9", "#c4b5fd" ]
const HEARTS = [ "#fb7185", "#f472b6", "#fda4af" ]

function Svg({ box = "0 0 24 24", children, glow }: { box?: string, children: React.ReactNode, glow?: string }) {
  return (
    <svg className={"block w-full overflow-visible"} style={glow ? { filter: `drop-shadow(0 0 1cqw ${glow})` } : undefined} viewBox={box}>
      {children}
    </svg>
  )
}

const Star: Shape = ({ index }) => (
  <Svg glow={CONFETTI[index % 4]}>
    <path d={"M12 1.500l3 7.300 7.800.6-6 5.100 1.900 7.600L12 18l-6.700 4.100 1.900-7.600-6-5.100 7.800-.6z"} fill={CONFETTI[index % 4]} />
  </Svg>
)
const Clock: Shape = () => (
  <Svg box={"0 0 100 104"} glow={"rgba(252,211,77,0.8)"}>
    <defs>
      <linearGradient id={"ev-gold"} x1={"0"} x2={"1"} y1={"0"} y2={"1"}>
        <stop offset={"0"} stopColor={"#fef3c7"} />
        <stop offset={"0.45"} stopColor={"#fbbf24"} />
        <stop offset={"1"} stopColor={"#b45309"} />
      </linearGradient>
    </defs>

    <circle cx={50} cy={9} fill={"none"} r={6} stroke={"url(#ev-gold)"} strokeWidth={4} />
    <circle cx={50} cy={58} fill={"url(#ev-gold)"} r={44} />
    <circle cx={50} cy={58} fill={"#1e1b4b"} r={35} stroke={"#92400e"} strokeWidth={1.5} />
    {Array.from({ length: 12 }, (_, i) => <path d={i % 3 ? "M50 28v4" : "M50 27v8"} key={i} stroke={"#fde68a"} strokeLinecap={"round"} strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30} 50 58)`} />)}
    <path d={"M50 60V40"} stroke={"#fff"} strokeLinecap={"round"} strokeWidth={6} />
    <path d={"M50 62V33"} stroke={"#fff"} strokeLinecap={"round"} strokeWidth={3.5} transform={"rotate(-16 50 58)"} />
    <circle cx={50} cy={58} fill={"#fbbf24"} r={5} />
    <path d={"M14 48q6-20 24-27"} fill={"none"} stroke={"#fff"} strokeLinecap={"round"} strokeOpacity={0.8} strokeWidth={3} />
  </Svg>
)
const Lantern: Shape = () => (
  <Svg box={"0 0 24 34"} glow={"rgba(248,113,22,0.8)"}>
    <path d={"M12 0v4"} stroke={"#fbbf24"} strokeWidth={1.2} />
    <ellipse cx={12} cy={13} fill={"#dc2626"} rx={11} ry={8.5} />
    <ellipse cx={12} cy={13} fill={"#fb923c"} fillOpacity={0.65} rx={5} ry={7} />
    <path d={"M12 4.500v17M6.500 6q-3 7 0 14M17.500 6q3 7 0 14"} fill={"none"} stroke={"#fbbf24"} strokeWidth={0.7} />
    <path d={"M7.500 3.500h9v2h-9zM7.500 20.500h9v2h-9z"} fill={"#fbbf24"} />
    <path d={"M9.500 23v7M12 23v10M14.500 23v7"} stroke={"#f87171"} strokeLinecap={"round"} strokeWidth={1.2} />
  </Svg>
)
const Coin: Shape = () => (
  <Svg glow={"rgba(251,191,36,0.7)"}>
    <circle cx={12} cy={12} fill={"#fbbf24"} r={11} stroke={"#b45309"} strokeWidth={1.5} />
    <rect fill={"#7f1d1d"} height={6.500} width={6.500} x={8.750} y={8.750} />
  </Svg>
)
const Heart: Shape = ({ index }) => (
  <Svg glow={"rgba(251,113,133,0.7)"}>
    <path d={"M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.400A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"} fill={HEARTS[index % 3]} />
    <path d={"M5.500 8.500a2.600 2.600 0 0 1 2.700-2.700"} fill={"none"} stroke={"#fff"} strokeLinecap={"round"} strokeOpacity={0.8} strokeWidth={1.500} />
  </Svg>
)
const LoveLetter: Shape = () => (
  <Svg box={"0 0 100 84"} glow={"rgba(244,114,182,0.8)"}>
    <g transform={"rotate(-9 50 42)"}>
      <rect fill={"#fff1f2"} height={58} rx={6} stroke={"#f472b6"} strokeWidth={2.5} width={84} x={8} y={14} />
      <path d={"M10 70l30-28M90 70L60 42"} stroke={"#f9a8d4"} strokeLinecap={"round"} strokeWidth={2.5} />
      <path d={"M9 18q1-4 6-4h70q5 0 6 4L55 48q-5 4-10 0z"} fill={"#fbcfe8"} stroke={"#f472b6"} strokeLinejoin={"round"} strokeWidth={2.5} />
      <path d={"M50 66C36 56 32 49 32 42a9.500 9.500 0 0 1 18-4 9.500 9.500 0 0 1 18 4c0 7-4 14-18 24z"} fill={"#e11d48"} stroke={"#9f1239"} strokeWidth={1.5} />
      <path d={"M37.500 42a4.500 4.500 0 0 1 4.500-4.500"} fill={"none"} stroke={"#fff"} strokeLinecap={"round"} strokeOpacity={0.9} strokeWidth={2.500} />
    </g>
  </Svg>
)
const Jasmine: Shape = () => (
  <Svg box={"-12 -12 24 24"} glow={"rgba(12,74,110,0.5)"}>
    {[ 0, 72, 144, 216, 288 ].map((angle) => <ellipse cy={-6.500} fill={"#fff"} key={angle} rx={3.900} ry={5.400} stroke={"#bae6fd"} strokeWidth={0.600} transform={`rotate(${angle})`} />)}
    <circle fill={"#fde047"} r={2.500} />
  </Svg>
)
const Drop: Shape = () => (
  <Svg glow={"rgba(56,189,248,0.8)"}>
    <path d={"M12 1.500c6 8 8 11 8 14a8 8 0 0 1-16 0c0-3 2-6 8-14z"} fill={"#7dd3fc"} fillOpacity={0.900} />
    <path d={"M8 14.500q0 4 3.500 5"} fill={"none"} stroke={"#fff"} strokeLinecap={"round"} strokeWidth={1.800} />
  </Svg>
)
const WaterGun: Shape = () => (
  <Svg box={"-28 4 130 88"} glow={"rgba(56,189,248,0.8)"}>
    <g transform={"rotate(12 40 48)"}>
      <path d={"M8 47Q-8 41-22 52"} fill={"none"} stroke={"#38bdf8"} strokeLinecap={"round"} strokeWidth={8} />
      <path d={"M8 46Q-7 41-18 48"} fill={"none"} stroke={"#e0f2fe"} strokeLinecap={"round"} strokeWidth={3} />
      {[ [ -23, 64, 4 ], [ -10, 60, 3 ], [ -12, 30, 3.5 ], [ -25, 38, 2.5 ] ].map(([ x, y, r ]) => <circle cx={x} cy={y} fill={"#7dd3fc"} key={y} r={r} stroke={"#e0f2fe"} />)}
      <rect fill={"#fde047"} height={9} width={12} x={56} y={31} />
      <rect fill={"#0ea5e9"} height={22} rx={11} stroke={"#e0f2fe"} strokeWidth={2.500} width={52} x={36} y={11} />
      <path d={"M45 18h24"} stroke={"#fff"} strokeLinecap={"round"} strokeOpacity={0.850} strokeWidth={4} />
      <path d={"M42 58q-1 16 17 14"} fill={"none"} stroke={"#c2410c"} strokeWidth={5} />
      <path d={"M30 37h58q9 0 9 9v5q0 8-8 8H76l6 23q1 5-4 5H66q-4 0-5-4l-6-24H34q-7 0-7-7v-9q0-6 3-6z"} fill={"#f97316"} stroke={"#9a3412"} strokeLinejoin={"round"} strokeWidth={2} />
      <path d={"M36 43h50"} stroke={"#fed7aa"} strokeLinecap={"round"} strokeWidth={3.500} />
      <path d={"M66 66l3 12"} stroke={"#9a3412"} strokeLinecap={"round"} strokeWidth={3} />
      <rect fill={"#fde047"} height={11} width={14} x={14} y={42} />
      <rect fill={"#ec4899"} height={17} rx={3} width={9} x={7} y={39} />
    </g>
  </Svg>
)
const Bat: Shape = () => (
  <Svg box={"-19 -9 38 20"} glow={"rgba(251,146,60,0.95)"}>
    <path d={"M0-3l2-3 1 3c5-6 12-7 19-3-5 1-6 5-6 8-4-3-7-1-8 3-3-3-6-2-8 3-2-5-5-6-8-3-1-4-4-6-8-3 0-3-1-7-6-8 7-4 14-3 19 3l1-3z"} fill={"#8b5cf6"} stroke={"#fed7aa"} strokeWidth={1} />
  </Svg>
)
const Pumpkin: Shape = () => (
  <Svg glow={"rgba(249,115,22,0.8)"}>
    <path d={"M12 6q-1-4 2-5"} fill={"none"} stroke={"#4d7c0f"} strokeLinecap={"round"} strokeWidth={2} />
    <ellipse cx={7} cy={14} fill={"#ea580c"} rx={6} ry={8} />
    <ellipse cx={17} cy={14} fill={"#ea580c"} rx={6} ry={8} />
    <ellipse cx={12} cy={14} fill={"#fb923c"} rx={5.500} ry={8.500} />
    <path d={"M6 12l2.500-3 1.500 3zM14 12l1.500-3L18 12zM5.500 15.500q6.500 6 13 0l-2 .5-1.500 1.500L13 16.500l-2 1-2-1-1.500 0z"} fill={"#1c0a00"} />
  </Svg>
)
const Web: Shape = () => (
  <Svg box={"0 0 100 100"}>
    <path d={"M100 0L4 14M100 0L20 46M100 0L54 80M100 0L86 96M76 3q3 9 5 9t15 12M52 7q6 17 12 18 3 12 28 24M26 11q9 27 19 31 6 12 44 32"} fill={"none"} stroke={"#f5f3ff"} strokeOpacity={0.850} strokeWidth={1.700} />
    <path d={"M45 42v24"} stroke={"#f5f3ff"} strokeWidth={1} />
    <path d={"M37 66l8 5 8-5M36 73h18M38 80l7-6 7 6"} fill={"none"} stroke={"#1a0b2e"} strokeWidth={2} />
    <circle cx={45} cy={73} fill={"#1a0b2e"} r={6} stroke={"#fb923c"} strokeWidth={1.200} />
  </Svg>
)
const SkyLantern: Shape = () => (
  <Svg box={"0 0 24 30"} glow={"rgba(251,146,60,0.95)"}>
    <path d={"M4 5q1-4 8-4t8 4l2 17q-2 5-10 5T2 22z"} fill={"#fb923c"} />
    <path d={"M6 14q6-6 12 0l1 8q-7 5-14 0z"} fill={"#fef08a"} fillOpacity={0.850} />
  </Svg>
)
const PETAL = "M0 0C-15-16-11-38 0-50 11-38 15-16 0 0z"
const Krathong: Shape = () => (
  <Svg box={"0 0 120 112"} glow={"rgba(253,224,71,0.7)"}>
    <defs>
      <linearGradient id={"ev-petal"} x1={"0"} x2={"0"} y1={"0"} y2={"1"}>
        <stop offset={"0"} stopColor={"#ec4899"} />
        <stop offset={"0.6"} stopColor={"#f9a8d4"} />
        <stop offset={"1"} stopColor={"#fdf2f8"} />
      </linearGradient>
    </defs>

    <ellipse cx={60} cy={101} fill={"#38bdf8"} fillOpacity={0.55} rx={56} ry={9} />
    <path d={"M14 102q14 5 30 5M76 107q16 0 30-5"} fill={"none"} stroke={"#e0f2fe"} strokeLinecap={"round"} strokeWidth={2} />
    {[ -76, -50, -25, 25, 50, 76 ].map((angle) => <path d={PETAL} fill={"url(#ev-petal)"} key={angle} stroke={"#be185d"} strokeWidth={1.2} transform={`translate(60 84) rotate(${angle}) scale(1.08)`} />)}
    <path d={"M38 44L46 74M82 44L74 74"} stroke={"#92400e"} strokeLinecap={"round"} strokeWidth={2} />
    <circle cx={38} cy={43} fill={"#fb923c"} r={2.5} />
    <circle cx={82} cy={43} fill={"#fb923c"} r={2.5} />
    <rect fill={"#fef3c7"} height={44} rx={3} stroke={"#fbbf24"} width={10} x={55} y={30} />
    <path d={"M60 2c10 12 9 24 0 26-9-2-10-14 0-26z"} fill={"#f97316"} />
    <path d={"M60 11c5 7 5 14 0 16-5-2-5-9 0-16z"} fill={"#fef9c3"} />
    {[ -62, 62, -32, 32, 0 ].map((angle) => <path d={PETAL} fill={"url(#ev-petal)"} key={angle} stroke={"#be185d"} strokeWidth={1.3} transform={`translate(60 88) rotate(${angle}) scale(0.82)`} />)}
    <path d={"M12 82q48 12 96 0-6 20-48 20T12 82z"} fill={"#15803d"} />

    {[ 12, 28, 44, 60, 76, 92 ].map((x, i) => {
      const drop = [ 0, 4, 6, 6, 4, 0 ][i]

      return <path d={`M${x} ${82 + drop}h16l-8 15z`} fill={"#4ade80"} key={x} stroke={"#166534"} strokeLinejoin={"round"} strokeWidth={1.2} />
    })}
  </Svg>
)
const Snowflake: Shape = () => (
  <Svg box={"-12 -12 24 24"} glow={"rgba(125,211,252,1)"}>
    {[ 0, 60, 120, 180, 240, 300 ].map((angle) => <path d={"M0 0V-11M0-7l-3-2.500M0-7l3-2.500M0-4l-2-1.700M0-4l2-1.700"} key={angle} stroke={"#fff"} strokeLinecap={"round"} strokeWidth={1.500} transform={`rotate(${angle})`} />)}
  </Svg>
)
const BELL = "M0 0C-15 2-18 15-19 28-20 38-23 43-29 47H29C23 43 20 38 19 28 18 15 15 2 0 0z"
const Bells: Shape = () => (
  <Svg box={"0 0 112 104"} glow={"rgba(252,211,77,0.6)"}>
    <defs>
      <linearGradient id={"ev-bell"} x1={"0"} x2={"1"} y1={"0"} y2={"0"}>
        <stop offset={"0"} stopColor={"#fde68a"} />
        <stop offset={"0.4"} stopColor={"#fbbf24"} />
        <stop offset={"1"} stopColor={"#b45309"} />
      </linearGradient>
    </defs>

    {[ -24, 24 ].map((angle) => (
      <g key={angle} transform={`translate(${56 + angle / 3} 26) rotate(${-angle}) scale(1.08)`}>
        <circle cy={53} fill={"#b45309"} r={6.5} />
        <path d={BELL} fill={"url(#ev-bell)"} stroke={"#92400e"} strokeLinejoin={"round"} strokeWidth={1.5} />
        <rect fill={"#fcd34d"} height={7} rx={3.5} stroke={"#92400e"} strokeWidth={1.5} width={62} x={-31} y={44} />
        <path d={"M-11 14q-3 8-3 18"} fill={"none"} stroke={"#fff"} strokeLinecap={"round"} strokeOpacity={0.85} strokeWidth={3.5} />
      </g>
    ))}

    <path d={"M53 26L38 56l9-3 4 8 9-31zM59 26l15 30-9-3-4 8-9-31z"} fill={"#b91c1c"} />
    <path d={"M56 25C46 4 20-2 16 14s22 22 40 11zM56 25C66 4 92-2 96 14S74 36 56 25z"} fill={"#dc2626"} stroke={"#7f1d1d"} strokeLinejoin={"round"} strokeWidth={1.8} />
    <path d={"M26 13q10-3 20 7M86 13q-10-3-20 7"} fill={"none"} stroke={"#fca5a5"} strokeLinecap={"round"} strokeWidth={3} />
    <circle cx={56} cy={25} fill={"#ef4444"} r={8} stroke={"#7f1d1d"} strokeWidth={1.8} />
  </Svg>
)

interface EventConfig {
  /** Tag colors. */
  badge:  string
  /** The small piece around the card. */
  bit:    Shape
  color:  string
  /** The item in the top right corner. */
  corner: Shape
  /** The item is drawn to fill the corner, not to float in it. */
  flush?: boolean
  label:  string
  /** Width of the corner item. */
  size?:  number
}

export const EVENTS: Record<CardEvent, EventConfig> = {
  new_year:         { label: "New Year", badge: "bg-indigo-950/80 text-amber-200 border-amber-300/50", color: "#fcd34d", bit: Star, corner: Clock },
  chinese_new_year: { label: "Chinese New Year", badge: "bg-red-950/80 text-amber-200 border-red-400/50", color: "#ef4444", bit: Coin, corner: Lantern },
  valentine:        { label: "Valentine", badge: "bg-pink-950/80 text-pink-200 border-pink-300/50", color: "#f472b6", bit: Heart, corner: LoveLetter },
  songkran:         { label: "Songkran", badge: "bg-sky-950/80 text-sky-100 border-sky-300/50", color: "#38bdf8", bit: ({ index }) => index % 2 ? <Drop index={index} /> : <Jasmine index={index} />, corner: WaterGun, size: 33 },
  halloween:        { label: "Halloween", badge: "bg-orange-950/80 text-orange-200 border-orange-400/50", color: "#f97316", bit: ({ index }) => index % 2 ? <Pumpkin index={index} /> : <Bat index={index} />, corner: Web, flush: true },
  loy_krathong:     { label: "Loy Krathong", badge: "bg-indigo-950/80 text-amber-100 border-amber-200/40", color: "#fbbf24", bit: SkyLantern, corner: Krathong },
  christmas:        { label: "Christmas", badge: "bg-emerald-950/80 text-emerald-100 border-emerald-300/50", color: "#7dd3fc", bit: Snowflake, corner: Bells },
}

function Sparkle({ color }: { color: string }) {
  return (
    <Svg box={"-12 -12 24 24"} glow={color}>
      <path d={"M0-12Q1.500-1.500 12 0 1.500 1.500 0 12-1.500 1.500-12 0-1.500-1.500 0-12z"} fill={"#fff"} />
    </Svg>
  )
}

function At({ animation, children, left, rotate, size, top }: { animation?: string, children: React.ReactNode, left: number, rotate?: number, size: number, top: number }) {
  return (
    <span className={"absolute block"} style={{ left: `${left.toFixed(2)}cqw`, top: `${top.toFixed(2)}cqw`, width: `${size.toFixed(2)}cqw`, rotate: rotate === undefined ? undefined : `${rotate}deg`, animation }}>
      {children}
    </span>
  )
}

/** The line and the corner item. Must sit inside the card's body. */
export function EventFrame({ event }: { event: CardEvent }) {
  const { bit: Bit, color, corner: Corner, flush, size = 22 } = EVENTS[event]

  return (
    <div aria-hidden className={"ev-layer pointer-events-none absolute inset-0 overflow-hidden"}>
      <style>{EVENT_KEYFRAMES}</style>
      <div className={"absolute inset-[2cqw] rounded-[3.5cqw] border-[0.6cqw] supports-[corner-shape:squircle]:rounded-[6.4cqw]"} style={{ borderColor: color, boxShadow: `0 0 2cqw ${color}, inset 0 0 1.500cqw ${color}` }} />

      {flush
        ? (
          <At left={65} size={30} top={0}>
            <Corner index={0} />
          </At>
        )
        : (
          <>
            <At animation={"ev-float 4s ease-in-out infinite"} left={91 - size} size={size} top={4.5}>
              <Corner index={0} />
            </At>

            <At animation={"ev-float 5s ease-in-out -2s infinite"} left={83 - size} size={7} top={5}>
              <Bit index={0} />
            </At>
          </>
        )}
    </div>
  )
}

interface FlyingProps {
  children: (index: number) => React.ReactNode
  count:    number
  /** Shortest and longest flight, in cqw. */
  distance: [ number, number ]
  salt:     number
  size:     [ number, number ]
}

/** Pieces that leave the card's edge all the way around, fly outward and fade. */
function Flying({ children, count, distance, salt, size }: FlyingProps) {
  return Array.from({ length: count }, (_, i) => {
    const pick = (offset: number, [ from, to ]: [ number, number ]) => from + spread(i, salt + offset) * (to - from)
    const width = pick(1, size)
    const along = ((i + spread(i, salt)) / count) * 500
    // Clockwise from the top left: the top and bottom are 100 long, the sides 150.
    const [ x, y, facing ] = along < 100
      ? [ along, 0, -90 ]
      : along < 250
        ? [ 100, along - 100, 0 ]
        : along < 350 ? [ 350 - along, 150, 90 ] : [ 0, 500 - along, 180 ]
    const angle = (facing + pick(2, [ -35, 35 ])) * Math.PI / 180
    // Shorter at the sides, where the next card usually is.
    const flight = pick(3, distance) * (facing % 180 ? 1 : 0.65)
    const seconds = pick(4, [ 2.6, 4.6 ])
    // Starts just inside the edge, where the card hides it.
    const left = Math.min(Math.max(x, 5), 95) - width / 2
    const top = Math.min(Math.max(y, 5), 145) - width / 2

    return (
      <span
        className={"absolute block opacity-0"}
        key={i}
        style={{
          left:        `${left.toFixed(2)}cqw`,
          top:         `${top.toFixed(2)}cqw`,
          width:       `${width.toFixed(2)}cqw`,
          animation:   `ev-fly ${seconds.toFixed(2)}s ease-out -${(spread(i, salt + 5) * seconds).toFixed(2)}s infinite`,
          "--ev-x":    `${(Math.cos(angle) * flight).toFixed(2)}cqw`,
          "--ev-y":    `${(Math.sin(angle) * flight).toFixed(2)}cqw`,
          "--ev-turn": `${pick(6, [ -70, 70 ]).toFixed(0)}deg`,
        } as React.CSSProperties}
      >
        {children(i)}
      </span>
    )
  })
}

/** The pieces and sparkles that fly out of the card. Must sit under the card, which hides where they start. */
export function EventParticles({ event }: { event: CardEvent }) {
  const { bit: Bit, color } = EVENTS[event]

  return (
    <div aria-hidden className={"ev-layer pointer-events-none absolute inset-0"}>
      <Flying count={14} distance={[ 16, 30 ]} salt={30} size={[ 5, 9 ]}>
        {(i) => <Bit index={i} />}
      </Flying>

      <Flying count={10} distance={[ 14, 34 ]} salt={50} size={[ 2.5, 5 ]}>
        {() => <Sparkle color={color} />}
      </Flying>
    </div>
  )
}
