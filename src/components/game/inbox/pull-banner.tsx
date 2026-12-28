import type { EchoPayload } from "@/lib/api/db/api.echo"
import { RARITY_COLORS } from "@/lib/const/const.rarity"
import { echoHit } from "@/lib/echo"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import Image from "next/image"
import { useEffect } from "react"

const SHOWN_MS = 4500

/** Drops in under the header when somebody gets an Eternal. */
export function PullBanner({ pull, onDone, onOpen }: { pull: EchoPayload, onDone: () => void, onOpen: () => void }) {
  const hit = echoHit(pull)
  const rarity = RARITY_COLORS[hit.rarity]

  useEffect(() => {
    const id = setTimeout(onDone, SHOWN_MS)

    return () => clearTimeout(id)
  }, [ onDone ])

  return (
    <motion.button
      animate={{ y: 0, opacity: 1, scale: 1 }}
      className={"glass-island pointer-events-auto flex h-16 w-full items-center gap-3 pl-3 pr-5 text-left"}
      exit={{ y: -24, opacity: 0, scale: 0.96 }}
      initial={{ y: -40, opacity: 0, scale: 0.94 }}
      role={"status"}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      type={"button"}
      onClick={() => {
        onDone()
        onOpen()
      }}
    >
      <Image alt={rarity.name} draggable={false} height={42} src={rarity.icon} width={42} />

      <span className={"min-w-0 flex-1 text-[0.9375rem]/5"}>
        <span className={"block truncate font-semibold text-stone-50"}>{`${pull.username} got ${rarity.name}`}</span>
        <span className={cn("block truncate font-medium", rarity.text)}>{hit.name}</span>
      </span>
    </motion.button>
  )
}
