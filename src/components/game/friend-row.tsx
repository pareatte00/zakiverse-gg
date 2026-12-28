"use client"

import { Avatar } from "@/components/game/profile/avatar"
import { ClaimButton } from "@/components/game/claim-button"
import type { FriendPayload } from "@/lib/api/db/api.friend"
import { cn } from "@/lib/utils"
import { useState } from "react"

const QUIET = "h-11 shrink-0 rounded-full px-3 text-[0.8125rem]/4.5 font-semibold text-stone-300 transition-[scale] active:scale-95 disabled:opacity-40"

/** Asks once more before it ends something. */
function EndButton({ label, question, disabled, onEnd }: { label: string, question: string, disabled: boolean, onEnd: () => void }) {
  const [ sure, setSure ] = useState(false)

  return (
    <button
      className={cn(QUIET, sure && "text-red-300")}
      disabled={disabled}
      type={"button"}
      onBlur={() => setSure(false)}
      onClick={() => {
        setSure(!sure)
        if (sure) onEnd()
      }}
    >
      {sure ? question : label}
    </button>
  )
}

interface FriendRowProps {
  player:   FriendPayload
  busy:     boolean
  onAdd:    () => void
  onRemove: () => void
  /** Opens their profile. */
  onVisit:  () => void
}

export function FriendRow({ player, busy, onAdd, onRemove, onVisit }: FriendRowProps) {
  return (
    <li className={"flex min-h-18 shrink-0 items-center gap-3 rounded-2xl bg-white/6 py-3 pl-3 pr-2"}>
      <button aria-hidden className={"shrink-0"} tabIndex={-1} type={"button"} onClick={onVisit}>
        <Avatar player={player} size={48} />
      </button>

      {/* Two buttons and a name do not fit beside each other on a small phone. */}
      <span className={cn("flex min-w-0 flex-1", player.status === "asked" ? "flex-col gap-1" : "items-center gap-2")}>
        <button aria-label={`${player.username}, see profile`} className={"flex min-h-11 min-w-0 flex-1 flex-col justify-center text-left"} type={"button"} onClick={onVisit}>
          <span className={"block text-[0.9375rem]/5 font-semibold text-stone-50 wrap-anywhere"}>{player.username}</span>
          {player.title && <span className={"block text-[0.8125rem]/4.5 text-stone-400"}>{player.title.label}</span>}
        </button>

        {player.status === "none" && <ClaimButton claiming={busy} className={"mr-1"} onClick={onAdd}>Add</ClaimButton>}
        {player.status === "sent" && <EndButton disabled={busy} label={"Request sent"} question={"Take it back?"} onEnd={onRemove} />}
        {player.status === "friend" && <EndButton disabled={busy} label={"Friends"} question={"Remove?"} onEnd={onRemove} />}

        {player.status === "asked" && (
          <span className={"flex items-center gap-2"}>
            <ClaimButton claiming={busy} onClick={onAdd}>Accept</ClaimButton>
            <button className={QUIET} disabled={busy} type={"button"} onClick={onRemove}>Decline</button>
          </span>
        )}
      </span>
    </li>
  )
}
