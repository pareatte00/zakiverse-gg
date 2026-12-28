import { EVENTS } from "@/components/game/event-effect"
import type { PlayerPayload, ProfilePayload } from "@/lib/api/db/api.profile"
import type { Rarity } from "@/components/game/game-card"
import { cosmeticOf } from "@/lib/cosmetics"

export const SHOWCASE_SIZE = 3

export const BIO_MAX = 60

/** What a search for exactly this unlocks. */
export const SEARCHES: Record<string, string> = {
  zaki:         "sesame",
  please:       "s_please",
  42:           "s_42",
  meow:         "s_meow",
  ramen:        "s_ramen",
  hello:        "s_hello",
  help:         "s_help",
  "free coins": "s_free",
  "one piece":  "s_treasure",
  "i love you": "s_love",
  password:     "s_password",
  bored:        "s_bored",
  eternal:      "s_eternal",
}

/** Codes of the challenges about looks that this profile passes. pictured is the rarity of the card on the picture, if it is one. */
export function looksOf(player: ProfilePayload, pictured: Rarity | null, friends: PlayerPayload[]): string[] {
  const { picture, cover, frame, title, showcase_cards: shown } = player
  const ids = shown.map((card) => card.id)
  const isFull = shown.length === SHOWCASE_SIZE
  const kinds = new Set(ids).size
  const animes = new Set(shown.map((card) => card.anime.title)).size
  const isTwin = !!picture?.code.startsWith("card:") && picture.code === cover?.code
  const tests: Record<string, boolean> = {
    trio_same:      isFull && kinds === 1,
    trio_core:      isFull && shown.every((card) => card.rarity === "common"),
    trio_big:       isFull && shown.every((card) => card.rarity === "prismatic"),
    trio_anime:     isFull && kinds === SHOWCASE_SIZE && animes === 1,
    trio_mixed:     isFull && animes === SHOWCASE_SIZE,
    twin_look:      isTwin,
    triple_look:    isTwin && ids.some((id) => picture?.code === `card:${id}`),
    all_earned:     !!cosmeticOf(picture?.code ?? "") && !!cosmeticOf(cover?.code ?? "") && !!cosmeticOf(frame),
    matching_frame: pictured === frame,
    basic:          frame === "common",
    festive:        frame in EVENTS,
    same_title:     friends.some((friend) => !!title && friend.title?.code === title.code),
    same_frame:     friends.some((friend) => friend.frame === frame),
    same_favorite:  friends.some((friend) => friend.showcase_card_ids.some((id) => ids.includes(id))),
  }

  return Object.keys(tests).filter((code) => tests[code])
}

/** Codes of the challenges about words that this bio passes. */
export function biosOf(bio: string, name: string): string[] {
  const text = bio.trim()
  const plain = text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")
  const tests: Record<string, boolean> = {
    quiet:        text.length === 1,
    bio_full:     bio.length === BIO_MAX,
    bio_caps:     (text.match(/\p{L}/gu)?.length ?? 0) >= 5 && text === text.toUpperCase() && text !== text.toLowerCase(),
    bio_emoji:    /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s]+$/u.test(text),
    bio_question: text.endsWith("?"),
    bio_number:   /^\d[\d\s.,]*$/.test(text),
    bio_mirror:   plain.length >= 3 && plain === [ ...plain ].reverse().join(""),
    bio_name:     text.toLowerCase().includes(name.toLowerCase()),
  }

  return Object.keys(tests).filter((code) => tests[code])
}

const CLOCK: Record<string, string> = { "11:11": "t_1111", "23:11": "t_1111", "4:04": "t_404", "16:04": "t_404", "12:34": "t_1234", "3:33": "t_333", "22:22": "t_2222" }

/** Codes of the challenges about the time that count right now. before is the last time this was asked. */
export function timesOf(now: Date, before: Date): string[] {
  const minute = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`
  const turned = (hour: number) => now.getHours() === hour && before.getHours() === (hour + 23) % 24 && now.getTime() - before.getTime() < 60_000

  return [
    CLOCK[minute],
    turned(20) && "t_reset",
    turned(0) && "t_midnight",
    now.getDay() === 5 && now.getDate() === 13 && "t_friday",
    now.getMonth() === 3 && now.getDate() === 1 && "t_april",
  ].filter((code): code is string => !!code)
}
