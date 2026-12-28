"use client"

import { GameIcon } from "@/components/game/game-icon"
import { findPushState, type PushState, turnPushOff, turnPushOn } from "@/lib/push"
import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

const HINT: Record<PushState, string> = {
  off:         "New packs and Eternals, on this phone",
  on:          "New packs and Eternals, on this phone",
  install:     "Tap Share, then Add to Home Screen. Open Zakiverse from there to turn this on.",
  denied:      "Blocked. Allow them for Zakiverse in the settings of your browser.",
  unsupported: "This browser cannot show them.",
}

/** Notifications outside of the game, for this phone or browser only. */
export function PushSwitch() {
  const [ state, setState ] = useState<PushState | null>(null)
  const [ busy, setBusy ] = useState(false)
  const [ failed, setFailed ] = useState(false)
  const canSwitch = state === "on" || state === "off"

  useEffect(() => void findPushState().then(setState), [])

  async function toggle() {
    setBusy(true)
    setFailed(false)

    try {
      setState(await (state === "on" ? turnPushOff() : turnPushOn()))
    }
    catch {
      setFailed(true)
      setState(await findPushState())
    }

    setBusy(false)
  }

  return (
    <div className={"flex items-center gap-3 rounded-3xl bg-white/6 p-4"}>
      <GameIcon name={"bell"} size={34} />

      <span className={"min-w-0 flex-1"}>
        <span className={"block text-[0.9375rem]/5 font-semibold text-stone-50"}>Notifications</span>
        <span className={cn("mt-0.5 block text-[0.8125rem]/4.5 text-stone-300", failed && "text-red-300")} role={failed ? "alert" : undefined}>{failed ? "Could not turn them on. Please try again." : state && HINT[state]}</span>
      </span>

      {canSwitch && (
        <button
          aria-checked={state === "on"}
          aria-label={"Notifications"}
          className={cn("relative h-8 w-13.5 shrink-0 rounded-full p-0.5 transition-colors after:absolute after:-inset-2 disabled:opacity-60", state === "on" ? "bg-emerald-500" : "bg-white/20")}
          disabled={busy}
          role={"switch"}
          type={"button"}
          onClick={toggle}
        >
          <span className={cn("block h-7 w-7 rounded-full bg-white shadow-md transition-transform", state === "on" && "translate-x-5.5")} />
        </button>
      )}
    </div>
  )
}
