import { drawBack, drawCard } from "@/components/game/pack-opening-3d/card-texture"
import { loadFoil } from "@/components/game/pack-opening-3d/materials"
import { drawPack, drawPackBack } from "@/components/game/pack-opening-3d/pack-texture"
import type { Textures } from "@/components/game/pack-opening-3d/stage"
import type { EnrichedPulledCard } from "@/components/game/pack-opening/use-pack-opening"
import type { PackArt } from "@/lib/api/db/api.pack"
import { DataTexture, SRGBColorSpace, Texture } from "three"

type Picture = HTMLCanvasElement

/** What every pack needs. */
let shared: Promise<[ Uint8Array, Picture, Picture ]> | undefined
let art: { id: string, picture: Promise<Picture> } | undefined
const faces = new WeakMap<EnrichedPulledCard[], Promise<Picture[]>>()

function findShared() {
  shared ??= Promise.all([ loadFoil(), drawPackBack(), drawBack() ])
  // Another try next time
  shared.catch(() => void (shared = undefined))

  return shared
}

function findArt(pack: PackArt) {
  if (art?.id !== pack.id) art = { id: pack.id, picture: drawPack(pack) }

  art.picture.catch(() => void (art = undefined))

  return art.picture
}

function findFaces(cards: EnrichedPulledCard[]) {
  const found = faces.get(cards) ?? Promise.all(cards.map(drawCard))

  faces.set(cards, found)
  found.catch(() => faces.delete(cards))

  return found
}

/** Gets everything that is known already, so that the opening does not have to wait for it. */
export function prepare(pack: PackArt, cards?: EnrichedPulledCard[]) {
  // Whoever needs them hears that it failed
  void Promise.allSettled([ findShared(), findArt(pack), cards && findFaces(cards) ])
}

function toTexture(picture: Picture) {
  const texture = new Texture(picture)

  texture.colorSpace = SRGBColorSpace
  texture.flipY = false
  texture.anisotropy = 8
  texture.needsUpdate = true

  return texture
}

/** New textures each time: they belong to one canvas and go with it. */
export async function loadTextures(pack: PackArt, cards: EnrichedPulledCard[]): Promise<Textures> {
  const [ [ foil, packBack, cardBack ], front, fronts ] = await Promise.all([ findShared(), findArt(pack), findFaces(cards) ])
  const back = toTexture(cardBack)
  const moves = new DataTexture(foil, 100, foil.length / 400)

  moves.needsUpdate = true

  return { foil: moves, front: toTexture(front), back: toTexture(packBack), cards: fronts.map((face) => ({ face: toTexture(face), back })) }
}

/**
 * Lets go of the pictures of the cards too, 3 MB each. They would pile up through a run of packs, and an iPhone
 * loads the page again when it holds too many. What every pack needs stays.
 */
export function dispose({ foil, front, back, cards: textures }: Textures, cards: EnrichedPulledCard[]) {
  for (const texture of [ foil, front, back, ...textures.map((card) => card.face) ]) texture.dispose()

  textures[0]?.back.dispose()
  faces.delete(cards)

  for (const { face } of textures) {
    const picture = face.image as Picture

    // Safari only gives the memory back once a canvas is empty
    picture.width = 0
    picture.height = 0
  }
}
