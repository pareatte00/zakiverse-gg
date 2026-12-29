/* eslint-disable @next/next/no-img-element */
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
const SkyLantern: Shape = () => (
  <Svg box={"0 0 24 30"} glow={"rgba(251,146,60,0.95)"}>
    <path d={"M4 5q1-4 8-4t8 4l2 17q-2 5-10 5T2 22z"} fill={"#fb923c"} />
    <path d={"M6 14q6-6 12 0l1 8q-7 5-14 0z"} fill={"#fef08a"} fillOpacity={0.850} />
  </Svg>
)
const Snowflake: Shape = () => (
  <Svg box={"-12 -12 24 24"} glow={"rgba(125,211,252,1)"}>
    {[ 0, 60, 120, 180, 240, 300 ].map((angle) => <path d={"M0 0V-11M0-7l-3-2.500M0-7l3-2.500M0-4l-2-1.700M0-4l2-1.700"} key={angle} stroke={"#fff"} strokeLinecap={"round"} strokeWidth={1.500} transform={`rotate(${angle})`} />)}
  </Svg>
)

interface EventConfig {
  /** There is a decoration for the top and right of its cards, in /event/edge. */
  hasEdge?: boolean
  /** Tag colors. */
  badge:    string
  /** The small piece around the card. */
  bit:      Shape
  color:    string
  label:    string
  /** How much of the 3D icon\'s picture is empty at its right and top, from 0 to 1. */
  empty:    [ number, number ]
}

export const EVENTS: Record<CardEvent, EventConfig> = {
  new_year:         { label: "New Year", badge: "bg-indigo-950/80 text-amber-200 border-amber-300/50", color: "#fcd34d", bit: Star, empty: [ 0.085, 0.125 ], hasEdge: true },
  chinese_new_year: { label: "Chinese New Year", badge: "bg-red-950/80 text-amber-200 border-red-400/50", color: "#ef4444", bit: Coin, empty: [ 0.18, 0.055 ] },
  valentine:        { label: "Valentine", badge: "bg-pink-950/80 text-pink-200 border-pink-300/50", color: "#f472b6", bit: Heart, empty: [ 0.08, 0.115 ] },
  songkran:         { label: "Songkran", badge: "bg-sky-950/80 text-sky-100 border-sky-300/50", color: "#38bdf8", bit: ({ index }) => index % 2 ? <Drop index={index} /> : <Jasmine index={index} />, empty: [ 0.13, 0.09 ] },
  halloween:        { label: "Halloween", badge: "bg-orange-950/80 text-orange-200 border-orange-400/50", color: "#f97316", bit: ({ index }) => index % 2 ? <Pumpkin index={index} /> : <Bat index={index} />, empty: [ 0.075, 0.075 ] },
  loy_krathong:     { label: "Loy Krathong", badge: "bg-indigo-950/80 text-amber-100 border-amber-200/40", color: "#fbbf24", bit: SkyLantern, empty: [ 0.035, 0.055 ] },
  christmas:        { label: "Christmas", badge: "bg-emerald-950/80 text-emerald-100 border-emerald-300/50", color: "#7dd3fc", bit: Snowflake, empty: [ 0.125, 0 ], hasEdge: true },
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

/** Width of the 3D icon in the corner. */
const ICON = 25
/** From the icon to the right and top of the art. */
const ICON_GAP = 4
/** Where the picture of the icon goes on the art, which is 95 wide: the card without its edge. */
const iconSpot = ([ emptyRight, emptyTop ]: [ number, number ]) => ({ left: 95 - ICON_GAP - ICON * (1 - emptyRight), top: ICON_GAP - ICON * emptyTop })

/** What the 3D cards draw into their picture, in cqw of the art. */
export function eventArt(event: CardEvent) {
  const { color, empty, hasEdge } = EVENTS[event]

  return { color, edge: hasEdge ? `/event/edge/${event}.svg` : null, icon: { src: `/event/${event}.svg`, size: ICON, ...iconSpot(empty) }}
}

/** Kept, so the browser does not drop them again. */
const loaded: HTMLImageElement[] = []

/** Loads the decorations before the first card needs them, or they come in after its picture. */
export function preloadEventArt() {
  if (loaded.length > 0) return

  for (const event of (Object.keys(EVENTS) as CardEvent[]).filter((key) => EVENTS[key].hasEdge)) {
    for (const src of [ `/event/edge/${event}.svg`, `/event/${event}.svg` ]) {
      const image = new Image()

      image.src = src
      loaded.push(image)
    }
  }
}

/** The line, the decoration along the top and right, and the 3D icon in their corner. Must sit inside the card's body. */
export function EventFrame({ event }: { event: CardEvent }) {
  const { color, empty, hasEdge } = EVENTS[event]
  const { left, top } = iconSpot(empty)

  return (
    <div aria-hidden className={"ev-layer pointer-events-none absolute inset-0 overflow-hidden"}>
      <style href={"event-effect"} precedence={"default"}>{EVENT_KEYFRAMES}</style>
      <div className={"absolute inset-[2cqw] rounded-[3.5cqw] border-[0.6cqw] supports-[corner-shape:squircle]:rounded-[6.4cqw]"} style={{ borderColor: color, boxShadow: `0 0 2cqw ${color}, inset 0 0 1.500cqw ${color}` }} />
      {hasEdge && <img alt={""} className={"absolute inset-0 w-full max-w-none"} decoding={"sync"} draggable={false} src={`/event/edge/${event}.svg`} />}

      <At animation={"ev-float 4s ease-in-out infinite"} left={left} size={ICON} top={top}>
        <img alt={""} className={"block w-full max-w-none"} decoding={"sync"} draggable={false} src={`/event/${event}.svg`} style={{ filter: "drop-shadow(0 0.8cqw 1.2cqw rgba(0,0,0,0.55))" }} />
      </At>

      <EventBit event={event} />
    </div>
  )
}

/** The small piece that floats beside the icon. */
export function EventBit({ event }: { event: CardEvent }) {
  const { bit: Bit, empty } = EVENTS[event]

  return (
    <At animation={"ev-float 5s ease-in-out -2s infinite"} left={iconSpot(empty).left - 6} size={7} top={5}>
      <Bit index={0} />
    </At>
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
