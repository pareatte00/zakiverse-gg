import { drawFit, gradient, loadFont, loadImage, newCanvas, roundPack } from "@/components/game/pack-opening-3d/canvas"
import type { PackArt } from "@/lib/api/db/api.pack"

/** A pack is 100 of these wide, as in pack-card.tsx: the strip on top, the art, and the seal below it. */
const CQW = 9.6
const HEIGHT = 191.6
const ART = { top: 18, height: 169 }
const STRIP = 18.5
const ART_END = ART.top + ART.height
const IRIDESCENT = [ "#c4b5fd", "#f9a8d4", "#a5f3fc", "#ddd6fe", "#fbcfe8", "#99f6e4", "#c4b5fd" ]
/** How much a tab leans: 16 degrees. */
const LEAN = -Math.tan(16 * Math.PI / 180)

/** Embossed silver, with a shimmer. */
function drawSeal(ctx: CanvasRenderingContext2D, top: number, height: number, colours: [ number, string ][]) {
  ctx.fillStyle = gradient(ctx, [ 0, top, 0, top + height ], colours)
  ctx.fillRect(0, top, 100, height)

  for (let y = top + 0.85; y < top + height; y += 1.7) {
    for (let x = 0.85; x < 100; x += 1.7) {
      ctx.beginPath()
      ctx.arc(x, y, 0.4, 0, 7)
      ctx.fillStyle = "rgba(0,0,0,0.25)"
      ctx.fill()
    }
  }

  ctx.save()
  ctx.globalCompositeOperation = "overlay"
  ctx.globalAlpha = 0.5
  ctx.fillStyle = gradient(ctx, [ 0, 0, 200, 0 ], IRIDESCENT)
  ctx.fillRect(0, top, 100, height)
  ctx.restore()
}

function withShadow(ctx: CanvasRenderingContext2D, y: number, blur: number, power: number, draw: () => void) {
  ctx.save()
  // Shadows do not follow the scale of the canvas
  Object.assign(ctx, { shadowColor: `rgba(0,0,0,${power})`, shadowOffsetY: y * CQW, shadowBlur: blur * 2 * CQW })
  draw()
  ctx.restore()
}

interface TabParams {
  text:    string
  /** Where the tab starts, and how much of it is before the letters. */
  x:       number
  before:  number
  colours: [ number, string ][]
  letters: string
  font:    string
}

/** A leaning tab with soft corners. Only the shape leans. Gives back where it ends. */
function drawTab(ctx: CanvasRenderingContext2D, { text, x, before, colours, letters, font }: TabParams) {
  const [ height, bottom ] = [ 12.62, ART_END - 11 ]
  const top = bottom - height

  ctx.font = `9.5px ${font}`

  const width = before + ctx.measureText(text).width + 3.8

  ctx.save()
  ctx.transform(1, 0, LEAN, 1, -LEAN * (top + height / 2), 0)
  ctx.beginPath()
  ctx.roundRect(x, top, width, height, 2.8)
  ctx.fillStyle = gradient(ctx, [ x + width * 0.35, top, x + width * 0.65, bottom ], colours)
  withShadow(ctx, 0.8, 1.2, 0.45, () => ctx.fill())
  ctx.clip()
  ctx.fillStyle = "rgba(255,255,255,0.6)"
  ctx.fillRect(x, top, width, 0.45)
  ctx.fillStyle = "rgba(0,0,0,0.12)"
  ctx.fillRect(x, bottom - 0.5, width, 0.5)
  ctx.restore()

  ctx.fillStyle = letters
  ctx.fillText(text, x + before, bottom - 2.7)

  return x + width
}

/** The front of a pack, flat, as it is in the shelf. */
export async function drawPack({ id, code, image, cards_per_pull: each, total_cards: total }: PackArt) {
  const style = getComputedStyle(document.body)
  const zaki = getComputedStyle(document.documentElement).getPropertyValue("--font-zaki") || style.getPropertyValue("--font-zaki")
  const [ art, logo ] = await Promise.all([ loadImage(image), loadImage("/logo.svg"), loadFont("10px", zaki), loadFont("500 10px", style.fontFamily) ])
  const { canvas, ctx } = newCanvas(100 * CQW, Math.round(HEIGHT * CQW))

  ctx.scale(CQW, CQW)
  ctx.imageSmoothingQuality = "high"

  // The art, darker toward its edges
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, ART.top, 100, ART.height)
  ctx.clip()
  drawFit(ctx, art, "cover", { x: 0, y: ART.top, width: 100, height: ART.height })

  for (const [ from, to ] of [ [ 0, 6 ], [ 100, 94 ] ]) {
    ctx.fillStyle = gradient(ctx, [ from, 0, to, 0 ], [ "rgba(0,0,0,0.3)", "rgba(0,0,0,0)" ])
    ctx.fillRect(Math.min(from, to), ART.top, 6, ART.height)
  }

  ctx.fillStyle = gradient(ctx, [ 0, ART.top, 0, ART.top + 30.8 ], [ [ 0, "rgba(0,0,0,0.6)" ], [ 0.4, "rgba(0,0,0,0.25)" ], [ 1, "rgba(0,0,0,0)" ] ])
  ctx.fillRect(0, ART.top, 100, 30.8)
  ctx.fillStyle = gradient(ctx, [ 0, ART_END, 0, ART_END - 34 ], [ [ 0, "rgba(0,0,0,0.8)" ], [ 0.55, "rgba(0,0,0,0.4)" ], [ 1, "rgba(0,0,0,0)" ] ])
  ctx.fillRect(0, ART_END - 34, 100, 34)
  ctx.restore()

  // The pack ID in its corner
  const size = 11 * Math.min(1, 5 / code.length)
  const corner = ART.top + 4.5

  ctx.font = `${size}px ${zaki}`

  const codeWidth = ctx.measureText(code).width

  withShadow(ctx, 0.4, 0.8, 0.7, () => {
    ctx.strokeStyle = "#fff"
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.moveTo(4.8, corner + 3.8 + 0.76 * size)
    ctx.lineTo(4.8, corner + 3.4)
    ctx.arcTo(4.8, corner + 0.3, 8, corner + 0.3, 3.1)
    ctx.lineTo(8.3 + codeWidth, corner + 0.3)
    ctx.stroke()
    ctx.lineWidth = 0.9
    ctx.lineJoin = "round"
    ctx.strokeText(code, 8.3, corner + 3.8 + 0.76 * size)
  })
  ctx.fillStyle = "#120d1a"
  ctx.fillText(code, 8.3, corner + 3.8 + 0.76 * size)

  // How many cards there are and come out. The gold tab goes over the other
  const gold = { text: `${total}T`, x: -4, before: 8.6, letters: "#17101f", font: zaki, colours: [ [ 0.08, "#fff3c4" ], [ 0.45, "#fbbf24" ], [ 0.6, "#f59e0b" ], [ 0.95, "#d9580b" ] ] as [ number, string ][] }

  ctx.font = `9.5px ${zaki}`
  drawTab(ctx, { text: `${each}C`, x: gold.x + gold.before + ctx.measureText(gold.text).width + 4.8, before: 3.8, letters: "#fff", font: zaki, colours: [ [ 0.08, "#ede0ff" ], [ 0.45, "#a78bfa" ], [ 0.95, "#6d28d9" ] ] })
  drawTab(ctx, gold)

  withShadow(ctx, 0.7, 1.4, 0.6, () => ctx.drawImage(logo, 82.4, ART_END - 24, 13, 13))

  // The same bars as in the shelf, out of its id
  let x = 4.6

  ctx.fillStyle = "rgba(255,255,255,0.4)"

  for (const digit of id.replace(/-/g, "")) {
    const value = parseInt(digit, 16)
    const width = value > 8 ? 1.2 : 0.8

    ctx.fillRect(x, ART_END - 8.4, width, 5.4)
    x += width + (value % 3 === 0 ? 0.8 : 0.4)
  }

  ctx.font = `500 3px ${style.fontFamily}`
  ctx.textAlign = "right"
  ctx.fillStyle = "rgba(255,255,255,0.3)"
  withShadow(ctx, 0.35, 0.7, 0.8, () => ctx.fillText("© ZAKIPEACHF 2026", 95.4, ART_END - 4))

  // The strip that is torn off, with its hole, and the seal at the bottom
  drawSeal(ctx, 0, STRIP, [ [ 0, "#e8e8ec" ], [ 0.2, "#d0d0d8" ], [ 0.6, "#b8b8c4" ], [ 0.7, "#a0a0b0" ], [ 0.8, "#8888a0" ], [ 0.85, "#707088" ], [ 0.9, "#585870" ], [ 0.95, "#404058" ], [ 1, "#303048" ] ])
  drawSeal(ctx, ART_END, HEIGHT - ART_END, [ [ 0, "#303048" ], [ 0.25, "#585870" ], [ 0.5, "#8888a0" ], [ 0.75, "#b8b8c4" ], [ 0.9, "#d0d0d8" ], [ 1, "#e8e8ec" ] ])

  const middle = STRIP / 2

  ctx.beginPath()
  ctx.arc(50, middle, 5, 0, 7)
  ctx.fillStyle = "#c9c6d6"
  ctx.fill()
  ctx.beginPath()
  ctx.arc(50, middle, 3.85, 0, 7)

  const hole = ctx.createRadialGradient(50, middle, 0, 50, middle, 3.85)

  hole.addColorStop(0.4, "#1a1a1a")
  hole.addColorStop(1, "#333")
  ctx.fillStyle = hole
  ctx.fill()

  // The light along the tear line
  ctx.globalAlpha = 0.5
  ctx.fillStyle = gradient(ctx, [ 0, 0, 200, 0 ], IRIDESCENT)
  ctx.fillRect(0, STRIP - 0.6, 100, 1.2)
  roundPack(ctx)

  return canvas
}

export async function drawPackBack() {
  const back = await loadImage("/opening/packback.webp")
  const { canvas, ctx } = newCanvas(back.width, back.height)

  ctx.drawImage(back, 0, 0)
  roundPack(ctx)

  return canvas
}
