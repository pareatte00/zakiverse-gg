"use client"

import { type CardEvent, EVENTS } from "@/components/game/event-effect"
import { useEffect, useRef } from "react"

const PIECES = 80
const GRAVITY = 1500
const LIFE_S = 2.6

interface Piece {
  x:     number
  y:     number
  vx:    number
  vy:    number
  size:  number
  turn:  number
  spin:  number
  color: string
  born:  number
}

/** Confetti from both sides, once for every new `burst`. */
function Confetti({ burst, colors }: { burst: number, colors: string[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const piecesRef = useRef<Piece[]>([])
  const colorsRef = useRef(colors)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")

    if (burst < 0 || !canvas || !ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const { clientWidth: wide, clientHeight: high } = canvas
    const dense = Math.min(window.devicePixelRatio, 2)
    let last = performance.now()
    let frame = 0

    canvas.width = wide * dense
    canvas.height = high * dense

    for (let i = 0; i < PIECES; i++) {
      const side = i % 2 ? 1 : -1

      piecesRef.current.push({
        x:     side < 0 ? -8 : wide + 8,
        y:     high * (0.62 + Math.random() * 0.12),
        vx:    -side * (0.25 + Math.random() * 0.75) * Math.min(wide, 480) * 1.35,
        vy:    -(0.55 + Math.random() * 0.45) * Math.sqrt(high) * 40,
        size:  9 + Math.random() * 8,
        turn:  Math.random() * 6,
        spin:  (Math.random() - 0.5) * 14,
        color: colorsRef.current[i % colorsRef.current.length],
        born:  last,
      })
    }

    const draw = (now: number) => {
      const step = Math.min(now - last, 40) / 1000

      last = now
      ctx.setTransform(dense, 0, 0, dense, 0, 0)
      ctx.clearRect(0, 0, wide, high)
      piecesRef.current = piecesRef.current.filter((piece) => piece.y < high + 20 && now - piece.born < LIFE_S * 1000)

      for (const piece of piecesRef.current) {
        piece.vx *= 1 - 1.1 * step
        piece.vy = Math.min(piece.vy + GRAVITY * step, 420)
        piece.x += piece.vx * step
        piece.y += piece.vy * step
        piece.turn += piece.spin * step

        ctx.save()
        ctx.globalAlpha = Math.min(1, (LIFE_S - (now - piece.born) / 1000) * 2)
        ctx.translate(piece.x, piece.y)
        ctx.rotate(piece.turn)
        // Thin and wide again, like paper that turns in the air
        ctx.scale(1, Math.cos(piece.turn * 1.7))
        ctx.fillStyle = piece.color
        ctx.fillRect(-piece.size / 2, -piece.size / 3.4, piece.size, piece.size / 1.7)
        ctx.restore()
      }

      if (piecesRef.current.length > 0) frame = requestAnimationFrame(draw)
    }

    frame = requestAnimationFrame(draw)

    return () => cancelAnimationFrame(frame)
  }, [ burst ])

  return <canvas className={"absolute inset-0 h-full w-full"} ref={canvasRef} />
}

/** Behind and over the packs of an event: spotlights and confetti in its color. The same for every event. */
export function EventStage({ event, burst }: { event: CardEvent, burst: number }) {
  const { color } = EVENTS[event]

  return (
    <div aria-hidden className={"pointer-events-none absolute inset-0 isolate"}>
      <span className={"absolute inset-0"} style={{ background: `radial-gradient(90% 55% at 50% 47%, color-mix(in srgb, ${color} 26%, transparent), transparent), linear-gradient(rgb(12 10 9 / 0.86), rgb(12 10 9 / 0.62))` }} />
      <span className={"event-beam left-[8%]"} style={{ "--beam": color, "--from": "-34deg", "--to": "-12deg" } as React.CSSProperties} />
      <span className={"event-beam left-[92%]"} style={{ "--beam": color, "--from": "34deg", "--to": "12deg" } as React.CSSProperties} />
      <span className={"event-beam left-1/2"} style={{ "--beam": "#fff7d6", "--from": "-5deg", "--to": "5deg" } as React.CSSProperties} />
      <Confetti burst={burst} colors={[ color, "#fcd34d", "#ffffff", color, "#fb7185" ]} />
    </div>
  )
}
