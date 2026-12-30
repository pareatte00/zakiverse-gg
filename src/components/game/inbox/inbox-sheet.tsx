"use client"

import { ClaimButton } from "@/components/game/claim-button"
import { GameIcon } from "@/components/game/game-icon"
import { GameLoader } from "@/components/game/game-loader"
import { DropBanner } from "@/components/game/inbox/drops"
import { RewardAmount } from "@/components/game/profile/amounts"
import { CardThumb } from "@/components/game/side-panel"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import type { EchoPayload } from "@/lib/api/db/api.echo"
import type { InboxMessagePayload } from "@/lib/api/db/api.inbox"
import type { PackPayload } from "@/lib/api/db/api.pack"
import { RARITY_COLORS } from "@/lib/const/const.rarity"
import { echoHit } from "@/lib/echo"
import { canClaim, isGift } from "@/lib/inbox"
import { timeAgo } from "@/lib/time-ago"
import { timeLeft } from "@/lib/time-left"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { useState } from "react"

const LAST_HOUR_MS = 3_600_000

export type InboxTab = "mail" | "pulls"

const DOT = <span aria-label={"New"} className={"absolute -right-0.5 top-0 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-stone-900"} role={"img"} />
/** Plain information: everything is on the row, nothing to tap. */
const NewsRow = ({ message }: { message: InboxMessagePayload }) => (
  <li className={"flex shrink-0 items-start gap-3 rounded-2xl bg-white/6 p-4"}>
    <span className={"relative shrink-0"}>
      <Image alt={""} draggable={false} height={38} src={"/nav/info.svg"} width={38} />
      {!message.is_read && DOT}
    </span>

    <span className={"min-w-0 flex-1"}>
      <span className={"flex items-baseline gap-3"}>
        <span className={"min-w-0 flex-1 text-[0.9375rem]/5 font-semibold text-stone-50"}>{message.title}</span>
        <span className={"shrink-0 text-[0.8125rem]/4.5 text-stone-400"}>{timeAgo(message.created_at)}</span>
      </span>

      <span className={"mt-0.5 block whitespace-pre-line text-[0.9375rem]/5 text-stone-300 wrap-anywhere"}>{message.body}</span>
    </span>
  </li>
)

interface GiftRowProps {
  message:  InboxMessagePayload
  isOpen:   boolean
  claiming: string | null
  onClaim:  () => void
  onToggle: () => void
}

/** Coins or tickets from the team. A tap shows what they wrote. */
function GiftRow({ message, isOpen, claiming, onClaim, onToggle }: GiftRowProps) {
  const isReady = canClaim(message)

  return (
    <li className={cn("shrink-0 rounded-2xl bg-white/6 transition-opacity duration-300", !isReady && "opacity-60")}>
      <div className={"flex min-h-18 items-center gap-3 pr-4"}>
        <button aria-expanded={isOpen} className={"flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left"} type={"button"} onClick={onToggle}>
          <span className={"relative shrink-0"}>
            <Image alt={""} draggable={false} height={38} src={"/nav/gift.svg"} width={38} />
            {!message.is_read && DOT}
          </span>

          <span className={"min-w-0 flex-1"}>
            <span className={"block text-[0.9375rem]/5 font-semibold text-stone-50"}>{message.title}</span>

            <span className={"mt-1 flex flex-wrap items-center gap-x-2.5"}>
              <RewardAmount className={"text-amber-200"} coin={message.coin} tickets={message.echo_ticket} />
              <span className={"text-[0.8125rem]/4.5 text-stone-400"}>{isReady && message.expires_at ? `${timeLeft(message.expires_at)} left` : timeAgo(message.created_at)}</span>
            </span>
          </span>
        </button>

        {isReady && <ClaimButton aria-label={`Claim ${message.title}`} claiming={claiming === message.id} disabled={!!claiming} onClick={onClaim}>Claim</ClaimButton>}
        {message.is_claimed && <GameIcon label={"Claimed"} name={"check"} size={26} />}
      </div>

      <div className={cn("grid transition-[grid-template-rows] duration-200", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <p className={"overflow-hidden text-[0.9375rem]/5.5 text-stone-300"} inert={!isOpen}>
          <span className={"block whitespace-pre-line px-4 pb-4 wrap-anywhere"}>{message.body}</span>
        </p>
      </div>
    </li>
  )
}

/** A big pull of a player. A tap opens its Echo Pick, until that ends. */
function PullRow({ pull, isPicked, onOpen }: { pull: EchoPayload, isPicked: boolean, onOpen: () => void }) {
  const card = echoHit(pull)
  const rarity = RARITY_COLORS[card.rarity]
  const left = new Date(pull.expires_at).getTime() - Date.now()
  const hasEnded = left <= 0
  const canPick = !hasEnded && !isPicked

  return (
    <li className={"shrink-0"}>
      <button
        className={cn("flex w-full items-center gap-3 rounded-3xl bg-white/6 p-3 text-left transition-[scale] enabled:active:scale-98", hasEnded && "opacity-45 grayscale")}
        disabled={hasEnded}
        type={"button"}
        onClick={onOpen}
      >
        <CardThumb className={"h-21 w-15 rounded-xl"} src={card.image} />

        <span className={"min-w-0 flex-1"}>
          <span className={"line-clamp-2 text-[1.0625rem]/5.5 font-semibold text-stone-50"}>{card.name}</span>

          <span className={cn("mt-1 flex items-center gap-1 text-[0.8125rem]/4.5 font-semibold", rarity.text)}>
            <Image alt={""} draggable={false} height={18} src={rarity.icon} width={18} />
            {rarity.name}
          </span>

          <span className={"mt-2 line-clamp-2 text-[0.8125rem]/4.5 text-stone-400 [overflow-wrap:anywhere]"}>
            {"Pulled by "}
            <span className={"font-medium text-stone-200"}>{pull.username}</span>
          </span>
        </span>

        {/* The same size in every state, so nothing moves after a pick. */}
        <span
          className={cn(
            "flex h-13 w-21 shrink-0 flex-col items-center justify-center rounded-2xl text-[0.9375rem]/5 font-semibold",
            canPick
              ? "bg-gradient-to-b from-amber-300 to-amber-500 text-stone-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_4px_14px_-4px_rgb(245_158_11/0.7)]"
              : "bg-white/10 text-stone-200",
          )}
        >
          {hasEnded ? "Ended" : isPicked ? "Picked" : "Pick"}
          {!hasEnded && <span className={cn("text-[0.8125rem]/4.5 font-medium tabular-nums", left < LAST_HOUR_MS && (canPick ? "text-red-800" : "text-red-300"))}>{timeLeft(pull.expires_at)}</span>}
        </span>
      </button>
    </li>
  )
}

interface InboxSheetProps {
  open:         boolean
  tab:          InboxTab
  /** null until they are loaded. */
  messages:     InboxMessagePayload[] | null
  pulls:        EchoPayload[] | null
  /** The new packs, for the banner on top. */
  packs:        PackPayload[]
  /** Their intro was not seen yet. */
  isSecret:     boolean
  pickedIds:    string[]
  /** The message that is being claimed, or "all". */
  claiming:     string | null
  failed:       boolean
  onOpenChange: (open: boolean) => void
  onTabChange:  (tab: InboxTab) => void
  onRead:       (id: string) => void
  onClaim:      (ids: string[], button: string) => void
  onOpenPull:   (pull: EchoPayload) => void
  /** Plays the intro of the new packs. */
  onOpenPacks:  () => void
}

const Empty = ({ children }: { children: string }) => <li className={"py-16 text-center text-[0.9375rem]/5 text-stone-300"}>{children}</li>

export function InboxSheet({ open, tab, messages, pulls, packs, isSecret, pickedIds, claiming, failed, onOpenChange, onTabChange, onRead, onClaim, onOpenPull, onOpenPacks }: InboxSheetProps) {
  const [ openId, setOpenId ] = useState<string | null>(null)
  const list = messages?.filter((message) => message.packs.length === 0)
  const ready = list?.filter(canClaim) ?? []

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className={"glass-panel mx-auto h-[80dvh] max-w-[480px] rounded-b-none border-b-0 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"}>
        <DrawerTitle className={"sr-only"}>Inbox</DrawerTitle>
        <DrawerDescription className={"sr-only"}>Gifts, news and big pulls</DrawerDescription>

        <div className={"mb-3 mt-4 flex shrink-0 rounded-full bg-black/30 p-1"}>
          {([ [ "mail", "Inbox", "/nav/mail.svg" ], [ "pulls", "Big pulls", "/nav/eternal.svg" ] ] as const).map(([ value, label, icon ]) => (
            <button
              aria-pressed={tab === value}
              className={cn("flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-transparent text-[0.9375rem]/5 font-semibold text-stone-300", tab === value && "glass-island-thumb text-stone-50")}
              key={value}
              type={"button"}
              onClick={() => onTabChange(value)}
            >
              <Image alt={""} draggable={false} height={22} src={icon} width={22} />
              {label}
            </button>
          ))}
        </div>

        {failed && <p className={"mb-3 text-center text-[0.9375rem]/5 text-red-300"} role={"alert"}>Could not claim. Please try again.</p>}

        <ul className={"flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain [scrollbar-width:none]"} key={tab}>
          {(tab === "mail" ? messages : pulls) === null && (
            <li>
              <GameLoader className={"mx-auto my-16"} />
            </li>
          )}

          {tab === "mail" && packs.length > 0 && (
            <li className={"mb-1 shrink-0"}>
              <DropBanner isSecret={isSecret} key={packs[0].id} packs={packs} onSee={onOpenPacks} />
            </li>
          )}

          {tab === "mail" && list?.map((message) => {
            if (!isGift(message)) return <NewsRow key={message.id} message={message} />

            return (
              <GiftRow
                claiming={claiming}
                isOpen={openId === message.id}
                key={message.id}
                message={message}
                onClaim={() => onClaim([ message.id ], message.id)}
                onToggle={() => {
                  setOpenId(openId === message.id ? null : message.id)
                  if (!message.is_read) onRead(message.id)
                }}
              />
            )
          })}

          {tab === "mail" && list?.length === 0 && packs.length === 0 && <Empty>Nothing here yet.</Empty>}
          {tab === "pulls" && pulls?.length === 0 && <Empty>No Zenith or Eternal in the last days.</Empty>}
          {tab === "pulls" && pulls?.map((pull) => <PullRow isPicked={pull.is_picked || pickedIds.includes(pull.id)} key={pull.id} pull={pull} onOpen={() => onOpenPull(pull)} />)}
        </ul>

        {tab === "mail" && ready.length > 1 && (
          <ClaimButton claiming={claiming === "all"} className={"mt-4 h-12 w-full text-[1.0625rem]/5.5"} disabled={!!claiming} onClick={() => onClaim(ready.map((message) => message.id), "all")}>
            <span className={"flex items-center gap-3"}>
              Claim all
              <RewardAmount className={"text-[1.0625rem]/5.5"} coin={ready.reduce((sum, message) => sum + message.coin, 0)} tickets={ready.reduce((sum, message) => sum + message.echo_ticket, 0)} />
            </span>
          </ClaimButton>
        )}
      </DrawerContent>
    </Drawer>
  )
}
