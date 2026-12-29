"use client"

import type { Rarity } from "@/components/game/game-card"
import { entrance, landsAfter, randomCrack, soundsAfter } from "@/components/game/pack-opening-3d/entrance"
import { Hint } from "@/components/game/pack-opening-3d/hint"
import { clock as shared, foil, frame, glow, type PackUniforms, print } from "@/components/game/pack-opening-3d/materials"
import { Environment, Lightformer, useGLTF } from "@react-three/drei"
import { useFrame, useThree } from "@react-three/fiber"
import { type RefObject, useEffect, useMemo, useRef, useState } from "react"
import { type BufferGeometry, type Group, MathUtils, type Mesh, type MeshPhysicalMaterial, type PerspectiveCamera, type Texture } from "three"

const MODEL = "/opening/pack.glb"
const FOV = 28
/** The cards grow a little once they are out. */
const CARD_SIZE = 1.2
/** One card on the next, in the pack and once they are out: then the borders show when the deck is tilted. */
const TIGHT = 0.0086
const LOOSE = 0.095
/** The model of a card is thicker than a real one. */
const THIN = 0.2
/** Where the cards lie in the pack and how far the pack slides off them, as in the simulation. */
const CARDS_AT = -0.1
const TRAVEL = 1.55
/** Seconds after the pack shows up: it moves in on the top, and that is where the finger tears. */
const ZOOM_IN = [ 0.45, 1.5 ] as const

/** Close, but with some space left and right of the pack. */
export const ZOOM = 0.78

/** For the page to draw at the same size and depth as the cards. */
export const coverSize = (width: number, height: number) => ({
  width:       0.8 * CARD_SIZE * height / visibleHeight(width, height),
  perspective: height / 2 / Math.tan(MathUtils.degToRad(FOV / 2)),
})
/** Seconds after the tear. */
const RISE = [ 0.18, 0.88 ] as const
const SETTLE = [ 0.78, 1.2 ] as const
/** The empty pack has dropped out of sight. */
const GONE = 1.35
const { damp, clamp, smoothstep } = MathUtils

/** Where the finger has turned, torn and tapped to. The page writes it and every frame follows. */
export interface Hand {
  isDown:  boolean
  turnX:   number
  turnY:   number
  /** How far the strip is to be torn, 0 to 1. */
  peel:    number
  dir:     1 | -1
  isTorn:  boolean
  current: number
  /** Which way each card left. */
  exits:   (1 | 0 | -1)[]
}

export interface Textures {
  /** The simulated foil. */
  foil:  Texture
  front: Texture
  back:  Texture
  cards: { face: Texture, back: Texture }[]
}

/** How much of the scene the screen shows: a card is as wide as it is in the game. */
export const visibleHeight = (width: number, height: number) => Math.max(1.55 * height / width, 2.6)

function useParts() {
  const { scene } = useGLTF(MODEL, false)
  const parts = useMemo(() => {
    const parts: Record<string, BufferGeometry> = {}

    scene.traverse((node) => {
      const mesh = node as Mesh

      if (!mesh.isMesh) return

      const material = (mesh.material as MeshPhysicalMaterial).name
      const owner = mesh.name.startsWith("Card") || !mesh.parent?.name || mesh.parent === scene ? mesh.name : mesh.parent.name

      parts[owner.startsWith("Card") ? owner : `${owner}${material}`] = mesh.geometry.clone()
    })

    return parts
  }, [ scene ])

  useEffect(() => () => Object.values(parts).forEach((part) => part.dispose()), [ parts ])

  return parts
}

interface StageProps {
  /** The rarity of each card, the first one on top. */
  cards:       Rarity[]
  /** Pixels: how wide the flat pack is that this one takes the place of. */
  startWidth?: number
  /** The best of them, for the hint. */
  best:        Rarity
  hand:        RefObject<Hand>
  isStill:     boolean
  /** What lies on the cards, one box each, turned the same way as its card. */
  covers:      RefObject<(HTMLElement | null)[]>
  onLand:      (card: number) => void
  /** The moment for its sound. */
  onReveal:    (card: number) => void
  onOut:       () => void
  /** The pack is on screen, and nothing has to be loaded any more. */
  onReady:     () => void
  textures:    Textures
}

export function Stage({ best, cards, covers, hand, isStill, onLand, onOut, onReady, onReveal, startWidth, textures }: StageProps) {
  const parts = useParts()
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const rigRef = useRef<Group>(null)
  const packRef = useRef<Group>(null)
  const stripRef = useRef<Group>(null)
  const cardRefs = useRef<(Group | null)[]>([])
  const time = useRef({ frame: 0, age: 0, torn: 0, isOut: false, peel: 0, shown: -1, since: 0, hasLanded: false, hasSounded: false, hit: 0 })
  const uniforms = useMemo<PackUniforms>(() => ({
    uPeel: { value: 0 },
    uDir:  { value: 1 },
    uOpen: { value: 0 },
    uRise: { value: 0 },
    uFoil: { value: textures.foil },
  }), [ textures ])
  const pack = useMemo(() => ({
    stripFront: foil(textures.front, "Strip", uniforms),
    stripBack:  foil(textures.back, "Strip", uniforms),
    bodyFront:  foil(textures.front, "Body", uniforms),
    bodyBack:   foil(textures.back, "Body", uniforms),
  }), [ textures, uniforms ])
  const [ cracks ] = useState(() => cards.map(() => randomCrack()))
  const looks = useMemo(() => cards.map((rarity, i) => ({
    face:  print(textures.cards[i].face, rarity),
    back:  print(textures.cards[i].back, null),
    frame: frame(rarity),
    glow:  glow(rarity),
    /** Where it lies in the deck, without its entrance. */
    depth: 0,
  })), [ cards, textures ])

  useFrame(({ clock, size, gl, scene }, delta) => {
    const state = time.current

    // The cards are not seen yet. Without this, the screen would stop for them right as the pack is torn
    if (state.frame === 2) {
      gl.compile(scene, camera)
      textures.cards.forEach(({ face, back }) => [ face, back ].forEach((texture) => gl.initTexture(texture)))
    }
    if (state.frame === 4) onReady()

    state.frame++

    const dt = Math.min(delta, 0.05)
    const now = isStill ? 0 : clock.elapsedTime
    const { isTorn, turnX, turnY, peel, dir, current, isDown, exits } = hand.current
    const distance = visibleHeight(size.width, size.height) / 2 / Math.tan(MathUtils.degToRad(FOV / 2))
    // Past the edge of a wide screen too: half the screen, and a leaning card with its glow
    const away = Math.max(2.6, visibleHeight(size.width, size.height) * size.width / size.height / 2 + 1.4)

    // It takes over from the flat pack, so it does not move before it is seen
    if (state.frame > 5) state.age += dt
    if (isTorn) state.torn += dt

    const t = state.torn
    const rise = smoothstep(t, ...RISE)
    const settle = smoothstep(t, ...SETTLE)
    // The cards stay where they are: it is the pack that slides down, off them
    const packY = -TRAVEL * rise - 3.2 * smoothstep(t, RISE[1] - 0.06, GONE) ** 1.6
    // Close to the top of the pack, from before the tear until the cards are out
    const near = isStill ? 0 : smoothstep(state.age, ...ZOOM_IN) * (1 - settle)
    const startsAt = startWidth ? size.height / visibleHeight(size.width, size.height) / startWidth : 1

    camera.position.set(0, near * MathUtils.lerp(0.55, CARDS_AT, smoothstep(t, 0, 0.45)), distance * MathUtils.lerp(MathUtils.lerp(startsAt, 1, smoothstep(state.age, ...ZOOM_IN)), ZOOM, near))

    // Pack and cards tilt as one, so the foil fits around the cards
    if (rigRef.current) {
      const { rotation } = rigRef.current
      const follow = isDown ? 22 : 7
      const sway = (1 - 0.6 * near) * smoothstep(state.age, ...ZOOM_IN)
      const lean = near * smoothstep(t, 0, 0.3)

      rotation.y = damp(rotation.y, turnY + Math.sin(now * 0.9) * (state.isOut ? 0.03 : 0.12) * sway - 0.16 * lean, follow, dt)
      rotation.x = damp(rotation.x, turnX + Math.sin(now * 0.7) * 0.03 * sway + 0.3 * lean, follow, dt)
      // A hard landing rocks the whole deck
      rotation.x += 0.9 * state.hit * dt
    }

    // The pack
    if (packRef.current) {
      packRef.current.position.y = packY
      packRef.current.visible = t < GONE
    }

    state.peel = damp(state.peel, isTorn ? 1.02 : peel, isDown ? 30 : 9, dt)
    uniforms.uPeel.value = state.peel
    uniforms.uDir.value = dir
    uniforms.uOpen.value = smoothstep(t, 0, RISE[0])
    uniforms.uRise.value = rise

    if (stripRef.current) {
      const fly = Math.max(0, t - 0.12)

      stripRef.current.position.set(dir * fly * 1.5, fly * 1.6 - fly * fly * 3.4, fly * 1.2)
      stripRef.current.rotation.set(fly * 1.5, 0, -dir * fly * 2.6)
      stripRef.current.visible = t < 1.2
    }

    // The card in front makes its entrance, bigger the rarer it is
    const rarity = cards[current]
    const crack = cracks[current]
    const lands = isStill ? 0.15 : landsAfter(rarity)

    if (state.isOut && state.shown !== current) Object.assign(state, { shown: current, since: 0, hasLanded: false, hasSounded: false })
    if (state.isOut) state.since += dt

    const isEntering = state.shown === current
    const pose = entrance(rarity, isStill ? 99 : isEntering ? state.since : 0, crack)

    state.hit = state.isOut ? pose.hit : 0
    shared.value = now

    if (isEntering && !state.hasSounded && state.since >= Math.min(lands, soundsAfter(rarity))) {
      state.hasSounded = true
      onReveal(current)
    }

    if (isEntering && !state.hasLanded && state.since >= lands) {
      state.hasLanded = true
      onLand(current)
    }

    // The cards: one deck, that the pack slides off
    cardRefs.current.forEach((card, i) => {
      if (!card) return

      const behind = i - current
      const { face, frame: border, glow: light } = looks[i]
      const isFront = behind === 0

      card.visible = isTorn

      if (behind < 0) {
        card.position.x = damp(card.position.x, away * exits[i], 8, dt)
        // Up when the rest is skipped
        card.position.y = exits[i] ? damp(card.position.y, 0.35, 5, dt) : damp(card.position.y, 3.6, 9, dt)
        // In front of the card that already turns under it
        card.position.z = Math.max(damp(card.position.z, 0.6, 5, dt), Math.abs(Math.sin(pose.turn)) * 0.5 + pose.lift + 0.06)
        card.rotation.z = damp(card.rotation.z, -0.5 * exits[i], 5, dt)
        // Off the screen, so there is nothing left to draw
        if (Math.abs(card.position.x) > away * 0.95 || card.position.y > 3.3) card.visible = false
      }
      else {
        const inPack = ((cards.length - 1) / 2 - i) * TIGHT
        // A card that turns needs room: the deck makes way as far as the card has not come closer
        const room = behind ? Math.max(0, Math.abs(Math.sin(pose.turn)) * 0.55 - pose.lift) : 0
        const depth = MathUtils.lerp(inPack, -behind * LOOSE, settle) - room

        card.position.y = CARDS_AT * (1 - settle) + (isFront ? pose.y : 0)
        looks[i].depth = state.isOut ? Math.min(damp(looks[i].depth, depth, 8, dt), room ? depth : 0) : depth
        card.position.z = looks[i].depth + (isFront ? pose.lift : 0)
        card.rotation.y = isFront ? pose.turn : 0
        card.rotation.x = isFront ? pose.tip : 0

        // A hard landing: the whole deck jumps
        if (state.isOut && pose.hit) {
          card.position.y -= 0.07 * pose.hit

          if (behind) {
            card.position.z -= 0.09 * Math.abs(pose.hit)
            card.rotation.z += (i % 2 ? 1 : -1) * 0.07 * Math.abs(pose.hit)
          }
        }

        card.scale.setScalar(MathUtils.lerp(1, CARD_SIZE, settle) * (isFront ? pose.scale : 1))
        card.scale.z *= THIN
        card.position.x = damp(card.position.x, 0, 10, dt)
        card.rotation.z = -card.position.x * 0.12
      }

      // Who is behind stays dark until it is their turn
      const lit = damp(face.emissive.r, isFront && pose.isLit ? 1 : behind < 0 ? face.emissive.r : 0, isFront && rarity !== "common" ? 45 : 9, dt)

      face.emissive.setScalar(lit)
      face.color.setScalar(0.07 * lit)
      // The borders behind tell nothing until the deck is out
      const show = border.userData.show as { value: number }

      show.value = behind > 0 ? settle : 1
      light.uniforms.uPower.value = damp(light.uniforms.uPower.value as number, isFront && state.isOut && cards[i] !== "common" ? Math.max((rarity === "prismatic" ? 0.13 : 0.19) + 0.05 * Math.sin(now * Math.PI), 0.5 * pose.glow) : 0, isFront ? 14 : 6, dt)

      // Nothing to see is still drawn all over the screen
      light.visible = light.uniforms.uPower.value > 0.004

      const { uSweep, uFlow, uOpen, uCrack } = face.userData as Record<string, { value: unknown } | undefined>

      if (uSweep && uFlow && uOpen && uCrack) {
        uSweep.value = isFront ? pose.sweep : 2
        uFlow.value = isFront ? pose.flow : 0
        uOpen.value = isFront ? pose.open : 2
        uCrack.value = [ crack.x, crack.y ]
      }

      face.emissiveIntensity = 0.8 * (1 + (isFront ? pose.flash : 0))

      // What lies on the card, turned like it: a pixel of the page is as long as one at the card
      const cover = covers.current[i]

      if (cover) cover.style.visibility = card.visible ? "" : "hidden"

      if (cover && card.visible && rigRef.current) {
        const unit = size.height / visibleHeight(size.width, size.height)
        const { rotation } = rigRef.current
        const { position, rotation: own, scale } = card

        // Its gem comes with its picture
        cover.style.opacity = `${behind < 0 ? 1 : isFront && pose.open < 1 ? 0 : lit}`
        cover.style.transform = `rotateX(${-rotation.x}rad) rotateY(${rotation.y}rad) translate3d(${position.x * unit}px, ${-position.y * unit}px, ${position.z * unit}px) rotateX(${-own.x}rad) rotateY(${own.y}rad) rotateZ(${-own.z}rad) scale(${scale.x / CARD_SIZE})`
      }
    })

    if (t > SETTLE[1] - 0.1 && !state.isOut) {
      state.isOut = true
      onOut()
    }
  })

  return (
    <>
      <Environment resolution={128}>
        <Lightformer color={"#ffffff"} intensity={2.6} position={[ 0, 4, 3 ]} rotation-x={Math.PI / 2} scale={[ 6, 3, 1 ]} />
        <Lightformer color={"#ffffff"} intensity={3} position={[ -4, 1, 3 ]} rotation-y={Math.PI / 2.6} scale={[ 0.7, 6, 1 ]} />
        <Lightformer color={"#d9c8ff"} intensity={2.4} position={[ 4, 0, 3 ]} rotation-y={-Math.PI / 2.6} scale={[ 1, 6, 1 ]} />
        <Lightformer color={"#9fdcff"} intensity={1.2} position={[ 0, -4, 2 ]} rotation-x={-Math.PI / 2} scale={[ 6, 2, 1 ]} />
      </Environment>

      <directionalLight intensity={1.5} position={[ -1.5, 2.5, 4 ]} />

      <group ref={rigRef}>
        <group ref={packRef}>
          <mesh frustumCulled={false} geometry={parts.BodyFront} material={pack.bodyFront} />
          <mesh frustumCulled={false} geometry={parts.BodyBack} material={pack.bodyBack} />

          <group ref={stripRef}>
            <mesh frustumCulled={false} geometry={parts.StripFront} material={pack.stripFront} />
            <mesh frustumCulled={false} geometry={parts.StripBack} material={pack.stripBack} />
          </group>

          {best !== "common" && <Hint best={best} isStill={isStill} uniforms={uniforms} />}
        </group>

        {looks.map((look, i) => (
          <group key={i} ref={(node) => { cardRefs.current[i] = node }} visible={false}>
            <mesh geometry={parts.CardFrame} material={look.frame} />
            <mesh geometry={parts.CardFace} material={look.face} />
            <mesh geometry={parts.CardBack} material={look.back} />

            <mesh material={look.glow} position-z={-0.012} renderOrder={-1}>
              <planeGeometry args={[ 1.4, 1.8 ]} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  )
}

export const clampPeel = (value: number) => clamp(value, 0, 1)
useGLTF.preload(MODEL, false)

/** A download that failed is remembered, so it has to be forgotten before another try. */
export const forgetModel = () => useGLTF.clear(MODEL)
