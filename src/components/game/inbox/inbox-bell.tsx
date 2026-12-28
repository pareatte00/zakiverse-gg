"use client"

import { GameIcon } from "@/components/game/game-icon"
import { useChallenges } from "@/components/provider/ChallengeProvider"
import { useInbox } from "@/components/provider/InboxProvider"
import { motion } from "framer-motion"

/** Opens the inbox. The bell rings when something new comes in. */
export function InboxBell() {
  const { unread, show } = useInbox()
  const { countTo } = useChallenges()

  return (
    <button
      aria-label={unread ? `Inbox, ${unread} new` : "Inbox"}
      className={"relative flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"}
      type={"button"}
      onClick={() => {
        show("mail")
        countTo("bell", 15)
      }}
    >
      <motion.span animate={unread ? { rotate: [ 0, 14, -11, 7, 0 ] } : { rotate: 0 }} className={"origin-top"} key={unread} transition={{ duration: 0.5 }}>
        <GameIcon name={"bell"} size={27} />
      </motion.span>

      {unread > 0 && <span className={"absolute right-0 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[0.6875rem] font-bold tabular-nums text-white"}>{unread > 9 ? "9+" : unread}</span>}
    </button>
  )
}
