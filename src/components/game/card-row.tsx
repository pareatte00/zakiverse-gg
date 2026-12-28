import type { CardEvent } from "@/components/game/event-effect"
import { GameCard, type Rarity } from "@/components/game/game-card"
import { CardThumb } from "@/components/game/side-panel"
import * as Dialog from "@radix-ui/react-dialog"
import type { ReactNode } from "react"

interface CardRowProps {
  anime?:   string
  event:    CardEvent | null
  image:    string
  name:     string
  rarity:   Rarity
  tag:      string | null
  /** What the row says beside the picture. */
  children: ReactNode
}

/** A card in a side panel's list. A tap shows the real card over the panel, a tap outside puts it away. */
export function CardRow({ anime, event, image, name, rarity, tag, children }: CardRowProps) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className={"flex w-full items-center gap-3 rounded-2xl bg-white/6 p-2 pr-3 text-left transition-[background-color,scale] hover:bg-white/10 active:scale-98"}>
        <CardThumb src={image} />
        {children}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className={"fixed inset-0 z-[110] bg-black/75 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"} />

        <Dialog.Content
          aria-describedby={undefined}
          className={"fixed inset-0 z-[111] m-auto h-fit w-64 outline-none duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-90 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-90"}
        >
          <Dialog.Title className={"sr-only"}>{name}</Dialog.Title>
          <GameCard noModal anime={anime} event={event} image={image} name={name} rarity={rarity} tag={tag ?? undefined} />
          <Dialog.Close className={"sr-only"}>Close</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
