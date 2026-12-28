import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import Image from "next/image"
import type { ReactNode } from "react"

interface SidePanelProps {
  open:         boolean
  side:         "left" | "right"
  title:        string
  description:  string
  children:     ReactNode
  onOpenChange: (open: boolean) => void
}

/** Glass panel that slides in from the edge of the screen, over an opened pack. A tap outside closes it. */
export function SidePanel({ open, side, title, description, children, onOpenChange }: SidePanelProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className={cn(
          "glass-panel z-[100] flex w-[min(21rem,86vw)] flex-col gap-0 p-0 text-stone-100 outline-none sm:max-w-none [&>button]:sr-only",
          side === "left" ? "rounded-l-none! border-l-0!" : "rounded-r-none! border-r-0!",
        )}
        overlayClassName={"z-[100] bg-black/40"}
        side={side}
        onOpenAutoFocus={(e) => {
          // The panel itself, not the close button that only screen readers get.
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus()
        }}
      >
        <SheetTitle className={"line-clamp-2 shrink-0 pb-3 px-4 pt-[calc(1.25rem+var(--safe-top))] text-lg font-semibold leading-tight text-stone-50"}>{title}</SheetTitle>
        <SheetDescription className={"sr-only"}>{description}</SheetDescription>

        <div className={"min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] [scrollbar-width:none]"}>
          {children}
        </div>
      </SheetContent>
    </Sheet>
  )
}

const MAL_IMAGES = "https://cdn.myanimelist.net/images/"
/** MyAnimeList also serves its pictures small, at a fraction of the size. */
const smallImage = (src: string) => src.startsWith(MAL_IMAGES) ? src.replace(MAL_IMAGES, "https://cdn.myanimelist.net/r/84x124/images/") : src

/** Small portrait of a card for the lists in a side panel. Loads only when it is about to be seen. */
export function CardThumb({ src, className }: { src: string, className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={""}
      className={cn("h-14 w-10 shrink-0 rounded-lg bg-white/10 object-cover", className)}
      decoding={"async"}
      draggable={false}
      loading={"lazy"}
      src={smallImage(src)}
      onError={(e) => {
        if (e.currentTarget.src !== src) e.currentTarget.src = src
      }}
    />
  )
}

export function EventMark({ event }: { event: string }) {
  return <Image alt={""} className={"h-4.5 w-4.5 shrink-0"} draggable={false} height={18} src={`/event/${event}.svg`} width={18} />
}
