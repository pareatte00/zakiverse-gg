import { type CardEvent, eventArt } from "@/components/game/event-effect"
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
/** How much more of a card this leaves out at each side than the art of game-card.tsx, in cqw. */
const OUTSIDE = 0.25
const NAME: Record<Rarity, string[]> = {
  common:    [ "#a8a29e" ],
  rare:      [ "#60a5fa" ],
  epic:      [ "#c084fc" ],
  legendary: [ "#fbbf24" ],
  prismatic: [ "#c4b5fd", "#f9a8d4", "#a5f3fc", "#ddd6fe" ],
}
/** Back, letters and border of an event card's tag, as in event-effect.tsx. The other cards show none. */
const TAGS: Record<CardEvent, [ string, string, string ]> = {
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

/** The line of an event, what hangs along the top and right, and the icon in the corner, as in event-effect.tsx. Part of the picture, so it is there while the card is still in its pack. */
function drawEvent(ctx: CanvasRenderingContext2D, { color, icon }: ReturnType<typeof eventArt>, edge: HTMLImageElement | null, picture: HTMLImageElement) {
  // There the art starts a little further out than the picture does here
  const at = (cqw: number) => (cqw - OUTSIDE) * CQW

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(at(2.3), at(2.3), 90.4 * CQW, 140.4 * CQW, 3.4 * CQW)
  ctx.strokeStyle = color
  ctx.lineWidth = 0.6 * CQW
  ctx.shadowColor = color
  ctx.shadowBlur = 2 * CQW
  ctx.stroke()
  ctx.restore()

  if (edge) ctx.drawImage(edge, at(0), at(0), 95 * CQW, 145 * CQW)

  ctx.save()
  ctx.shadowColor = "rgba(0,0,0,0.55)"
  ctx.shadowBlur = 2.4 * CQW
  ctx.shadowOffsetY = 0.8 * CQW
  ctx.drawImage(picture, at(icon.left), at(icon.top), icon.size * CQW, icon.size * CQW * picture.height / picture.width)
  ctx.restore()
}

/** The front of a card without its border: picture, tag, name, anime and rarity. */
export async function drawCard({ name, anime_title: anime, image, background_image: background, rarity, tag_name, event }: EnrichedPulledCard) {
  const tag = event && event in TAGS ? tag_name : undefined
  const decoration = event && event in TAGS ? eventArt(event) : null
  const family = getComputedStyle(document.body).fontFamily
  const [ art, behind, icon, edge, eventIcon ] = await Promise.all([
    image ? loadImage(image) : null,
    background && image ? loadImage(background) : null,
    loadImage(RARITY_COLORS[rarity].icon),
    decoration?.edge ? loadImage(decoration.edge) : null,
    decoration ? loadImage(decoration.icon.src) : null,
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

  // Before the dark part under the name, so the line fades out toward it
  if (decoration && eventIcon) drawEvent(ctx, decoration, edge, eventIcon)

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

  if (event && tag) {
    const [ back, letters, border ] = TAGS[event]
    const text = tag.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase())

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
