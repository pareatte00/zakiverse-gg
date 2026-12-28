import type { CardEvent } from "@/components/game/event-effect"
import type { Rarity } from "@/components/game/game-card"
import { drawFit, gradient, loadFont, loadImage, newCanvas } from "@/components/game/pack-opening-3d/canvas"
import type { EnrichedPulledCard } from "@/components/game/pack-opening/use-pack-opening"
import { RARITY_COLORS } from "@/lib/const/const.rarity"

/** A card is 100 of these wide. The frame of the model covers what is outside of the picture. */
const CQW = 8
const EDGE = 2.75 * CQW
const WIDTH = 100 * CQW - 2 * EDGE
const HEIGHT = 150 * CQW - 2 * EDGE
const LEFT = 5 * CQW
const NAME: Record<Rarity, string[]> = {
  common:    [ "#a8a29e" ],
  rare:      [ "#60a5fa" ],
  epic:      [ "#c084fc" ],
  legendary: [ "#fbbf24" ],
  prismatic: [ "#c4b5fd", "#f9a8d4", "#a5f3fc", "#ddd6fe" ],
}
/** Back, letters and border of the tag, as in game-card.tsx and event-effect.tsx. */
const TAGS: Record<Rarity | CardEvent, [ string, string, string ]> = {
  common:           [ "#292524", "#a8a29e", "#57534e" ],
  rare:             [ "#172554", "#93c5fd", "#3b82f6" ],
  epic:             [ "#3b0764", "#d8b4fe", "#a855f7" ],
  legendary:        [ "#451a03", "#fcd34d", "#f59e0b" ],
  prismatic:        [ "#083344", "#67e8f9", "#22d3ee" ],
  new_year:         [ "#1e1b4b", "#fde68a", "#fcd34d" ],
  chinese_new_year: [ "#450a0a", "#fde68a", "#f87171" ],
  valentine:        [ "#500724", "#fbcfe8", "#f9a8d4" ],
  songkran:         [ "#082f49", "#e0f2fe", "#7dd3fc" ],
  halloween:        [ "#431407", "#fed7aa", "#fb923c" ],
  loy_krathong:     [ "#1e1b4b", "#fef3c7", "#fde68a" ],
  christmas:        [ "#022c22", "#d1fae5", "#6ee7b7" ],
}

/** Writes a line in smaller letters when it is too long, and narrower ones when that is not enough. */
function write(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, y: number) {
  const room = WIDTH - 28 * CQW

  ctx.font = font(size)
  ctx.font = font(size * Math.max(0.75, Math.min(1, room / ctx.measureText(text).width)))
  ctx.fillText(text, LEFT, y, room)
}

/** The front of a card without its border: picture, tag, name, anime and rarity. */
export async function drawCard({ name, anime_title: anime, image, background_image: background, rarity, tag_name: tag, event }: EnrichedPulledCard) {
  const family = getComputedStyle(document.body).fontFamily
  const [ art, behind, icon ] = await Promise.all([
    image ? loadImage(image) : null,
    background && image ? loadImage(background) : null,
    loadImage(RARITY_COLORS[rarity].icon),
    loadFont("600 64px", family),
  ])
  const { canvas, ctx } = newCanvas(WIDTH, HEIGHT)
  const box = { x: 0, y: 0, width: WIDTH, height: HEIGHT }

  ctx.imageSmoothingQuality = "high"
  ctx.fillStyle = "#292524"
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  if (behind) {
    // The same picture twice needs the back one out of focus
    if (background === image) ctx.filter = "blur(18px) brightness(0.55)"

    drawFit(ctx, behind, "cover", box, 1.15)
    ctx.filter = "none"
  }

  if (art) drawFit(ctx, art, behind ? "contain" : "cover", box, behind ? 1.1 : 1.05)

  ctx.fillStyle = gradient(ctx, [ 0, HEIGHT, 0, HEIGHT * 0.65 ], [ [ 0, "rgba(12,10,9,0.95)" ], [ tag ? 0.45 : 0.38, "rgba(12,10,9,0.75)" ], [ tag ? 1 : 0.85, "rgba(12,10,9,0)" ] ])
  ctx.fillRect(0, HEIGHT * 0.65, WIDTH, HEIGHT * 0.35)

  const nameY = HEIGHT - (anime ? 18 : 10) * CQW

  ctx.fillStyle = gradient(ctx, [ LEFT, 0, 60 * CQW, 0 ], NAME[rarity])
  write(ctx, name, (size) => `600 ${size}px ${family}`, 8 * CQW, nameY)

  if (anime) {
    ctx.fillStyle = "#a8a29e"
    write(ctx, anime, (size) => `italic 400 ${size}px ${family}`, 6 * CQW, HEIGHT - 9.5 * CQW)
  }

  ctx.drawImage(icon, WIDTH - 20.5 * CQW, HEIGHT - 23.5 * CQW, 16 * CQW, 16 * CQW)

  if (tag) {
    const [ back, letters, border ] = TAGS[event ?? rarity] ?? TAGS[rarity]
    const text = event ? tag.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase()) : tag

    ctx.font = `600 ${4.5 * CQW}px ${family}`

    const [ width, height ] = [ ctx.measureText(text).width + 6 * CQW, 7 * CQW ]
    const top = nameY - 9 * CQW - height

    ctx.beginPath()
    ctx.roundRect(LEFT, top, width, height, height / 2)
    ctx.globalAlpha = 0.85
    ctx.fillStyle = back
    ctx.fill()
    ctx.globalAlpha = 0.5
    ctx.strokeStyle = border
    ctx.lineWidth = 0.4 * CQW
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = letters
    ctx.fillText(text, LEFT + 3 * CQW, top + 5.05 * CQW)
  }

  return canvas
}

/** The back of every card. Its own border is left out, because the frame of the model takes its place. */
export async function drawBack() {
  const back = await loadImage("/card-back.svg")
  const { canvas, ctx } = newCanvas(WIDTH, HEIGHT)
  const border = 4.6 * CQW

  ctx.drawImage(back, -border, -border, WIDTH + 2 * border, HEIGHT + 2 * border)

  return canvas
}
