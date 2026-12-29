"use client"

import { type CardPicker, CollectionScreen } from "@/components/game/collection-screen"
import { CombineReveal } from "@/components/game/combine-reveal"
import { CombineSets } from "@/components/game/combine-sets"
import { CombineTray } from "@/components/game/combine-tray"
import { GameLoader } from "@/components/game/game-loader"
import { PageShell } from "@/components/game/profile/page-shell"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useUser } from "@/components/provider/UserProvider"
import type { CardPayload } from "@/lib/api/db/api.card"
import { SETS } from "@/lib/hook/use-set-anime"
import { challengeBuyHint, challengeFindSets, challengeTrySet, type SetPayload, type SetsPayload } from "@/lib/api/db/api.challenge"
import type { ProfilePayload } from "@/lib/api/db/api.profile"
import { cosmeticFrom } from "@/lib/cosmetics"
import { useGameSound } from "@/lib/hook/use-game-sound"
import { getRemote, setRemote, useRemote } from "@/lib/hook/use-remote"
import { useViews } from "@/lib/hook/use-views"
import { ME } from "@/lib/me"
import { AnimatePresence } from "framer-motion"
import { useRouter } from "next/navigation"
import { useState } from "react"

const FAILED = "That did not work. Please try again."
const PAGES = [ "sets", "combine" ]

function changeSet(code: string, change: Partial<SetPayload>) {
  const now = getRemote<SetsPayload>(SETS)

  if (now) setRemote(SETS, { ...now, sets: now.sets.map((set) => set.code === code ? { ...set, ...change } : set) })
}

/** Choosing the cards of one set from the collection. Only the API knows which ones belong. */
function Solve({ set, hintPrice, onBack }: { set: SetPayload, hintPrice: number, onBack: () => void }) {
  const { play } = useGameSound()
  const { coin, setCoin } = useUser()
  const { check } = useChallenges()
  const { code, size, title } = set
  const [ picked, setPicked ] = useState<CardPayload[]>([])
  const [ message, setMessage ] = useState(`Find the ${size} cards`)
  const [ misses, setMisses ] = useState(0)
  const [ busy, setBusy ] = useState<"combine" | "hint" | null>(null)
  const [ isWon, setIsWon ] = useState(false)
  const prize = cosmeticFrom(code)
  const ids = picked.map((card) => card.id)
  const picker: CardPicker = { anime: set.anime ? { id: set.anime.id, name: set.anime.title } : undefined, isFull: picked.length === size, picked: ids, onPick: toggle }

  function toggle(card: CardPayload) {
    if (busy) return

    setPicked((now) => now.some((item) => item.id === card.id) ? now.filter((item) => item.id !== card.id) : now.length < size ? [ ...now, card ] : now)
  }

  async function combine() {
    if (busy) return

    setBusy("combine")

    const answer = await challengeTrySet(code, ids).catch(() => null)
    const payload = answer?.response?.payload

    setBusy(null)

    if (payload?.is_solved) {
      setIsWon(true)
      changeSet(code, { is_solved: true, can_hint: false })

      return
    }

    play("card-skip")
    setMisses((count) => count + 1)
    setMessage(!payload ? answer?.response?.error?.message ?? FAILED : payload.belong ? `${payload.belong} of ${size} belong` : "None of these belong")
  }

  async function buyHint() {
    if (busy) return

    if (coin !== null && coin < hintPrice) {
      setMessage(`A hint costs ${hintPrice} coins. You have ${coin}.`)

      return
    }

    setBusy("hint")

    const answer = await challengeBuyHint(code, ids).catch(() => null)
    const payload = answer?.response?.payload

    setBusy(null)

    if (!payload) {
      setMessage(answer?.response?.error?.message ?? FAILED)

      return
    }

    setCoin(payload.coin)
    changeSet(code, { hints: payload.hints, can_hint: payload.can_hint })
  }

  /** The new title may finish other challenges, and their banner waits for the reveal to close. */
  function leave() {
    check()
    onBack()
  }

  return (
    <PageShell title={title} onBack={onBack}>
      <div className={"pb-16"}>
        <CollectionScreen picker={picker} />
      </div>

      <CombineTray busy={busy} hintPrice={hintPrice} hints={set.hints} message={message} misses={misses} picked={picked} size={size} onCombine={combine} onHint={set.can_hint ? buyHint : undefined} onRemove={toggle} />

      <AnimatePresence>
        {isWon && (
          <CombineReveal
            cards={picked.map((card) => ({ name: card.name, anime: card.anime?.title ?? "", image: card.image, rarity: card.rarity }))}
            image={getRemote<ProfilePayload>(ME)?.picture?.image || picked[0].image}
            reward={prize?.art ? { kind: prize.kind, art: prize.art, name: prize.name, colors: prize.colors ?? [] } : null}
            title={title}
            onClose={leave}
          />
        )}
      </AnimatePresence>
    </PageShell>
  )
}

interface CombinePagesProps {
  code:     string | null
  onBack:   () => void
  onChoose: (code: string) => void
}

/** The list of sets, or one of them with a code. */
function CombinePages({ code, onBack, onChoose }: CombinePagesProps) {
  const { data, failed } = useRemote(SETS, challengeFindSets)
  const set = data?.sets.find((item) => item.code === code)

  if (data && set) return <Solve hintPrice={data.hint_price} key={set.code} set={set} onBack={onBack} />
  if (data) return <CombineSets sets={data.sets} onBack={onBack} onChoose={onChoose} />

  return (
    <PageShell title={"Challenges"} onBack={onBack}>
      {failed ? <p className={"py-16 text-center text-[0.9375rem]/5 text-stone-300"}>Could not load the challenges.</p> : <GameLoader className={"mx-auto my-16"} />}
    </PageShell>
  )
}

/** The collection, with the pages for combining over it. It stays loaded under them. */
export function CombineScreen() {
  const router = useRouter()
  const { view, params, open, back } = useViews()
  const isOver = view !== null && PAGES.includes(view)

  return (
    <>
      <div className={isOver ? "hidden" : "contents"}>
        <CollectionScreen onCombine={() => open({ view: "sets" })} />
      </div>

      {isOver && (
        <CombinePages
          code={view === "combine" ? params.get("set") : null}
          // Somebody who came from their profile goes back there.
          onBack={params.has("from") ? () => router.back() : back}
          onChoose={(code) => open({ view: "combine", set: code })}
        />
      )}
    </>
  )
}
