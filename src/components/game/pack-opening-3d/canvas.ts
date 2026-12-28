import { retry } from "@/components/game/pack-opening-3d/retry"

/** Loads a picture in a way that WebGL may use it, which asks more of its server than an <img> does. */
export function loadImage(src: string) {
  return retry(() => new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()

    image.crossOrigin = "anonymous"
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Could not load ${src}`))
    image.src = src
  }))
}

/**
 * Waits for a font before it is drawn with. Only for the first of the family: the stand-in after it is made of
 * Arial, which Android does not have, and one font that is missing fails them all.
 */
export async function loadFont(size: string, family: string) {
  await document.fonts.load(`${size} ${family.split(",")[0]}`).catch(() => {})
}

export function newCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas")

  canvas.width = width
  canvas.height = height

  return { canvas, ctx: canvas.getContext("2d")! }
}

interface Box {
  x:      number
  y:      number
  width:  number
  height: number
}

/** Like object-fit in CSS, around the middle of the box. */
export function drawFit(ctx: CanvasRenderingContext2D, image: HTMLImageElement, fit: "cover" | "contain", { x, y, width, height }: Box, zoom = 1) {
  const scale = Math[fit === "cover" ? "max" : "min"](width / image.width, height / image.height) * zoom

  ctx.drawImage(image, x + (width - image.width * scale) / 2, y + (height - image.height * scale) / 2, image.width * scale, image.height * scale)
}

/** Cuts a picture to the soft corners of a pack, which is as wide as the picture. */
export function roundPack(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = "destination-in"
  ctx.beginPath()
  // The model ends a hair before its picture does
  ctx.roundRect(width * 0.005, width * 0.005, width * 0.99, height - width * 0.01, width * 0.045)
  ctx.fill()
}

/** A gradient with its colours evenly spread, or each at its own place. */
export function gradient(ctx: CanvasRenderingContext2D, [ x0, y0, x1, y1 ]: number[], colours: (string | [ number, string ])[]) {
  const fill = ctx.createLinearGradient(x0, y0, x1, y1)

  colours.forEach((colour, i) => {
    if (typeof colour === "string") fill.addColorStop(colours.length > 1 ? i / (colours.length - 1) : 0, colour)
    else fill.addColorStop(...colour)
  })

  return fill
}
