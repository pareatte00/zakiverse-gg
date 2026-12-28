"use client"

import { ChevronLeft } from "lucide-react"
import { type ReactNode, useEffect } from "react"

interface PageShellProps {
  title:     string
  onBack:    () => void
  /** On the right of the bar. */
  trailing?: ReactNode
  children:  ReactNode
}

/** A page over the profile: a glass bar with the way back in place of the header, and the content under it. */
export function PageShell({ title, onBack, trailing, children }: PageShellProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onBack()
    }

    window.addEventListener("keydown", onKey)

    return () => window.removeEventListener("keydown", onKey)
  }, [ onBack ])

  return (
    <>
      <div className={"pointer-events-none fixed left-1/2 top-0 z-40 w-full max-w-[480px] -translate-x-1/2 px-4 pt-[calc(0.75rem+var(--safe-top))]"}>
        <header className={"glass-island pointer-events-auto flex h-14 items-center gap-1 pl-1.5 pr-3"}>
          <button aria-label={"Back"} className={"flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-stone-50 transition-[scale] active:scale-90"} type={"button"} onClick={onBack}>
            <ChevronLeft className={"h-6 w-6"} />
          </button>

          <h2 className={"line-clamp-2 min-w-0 flex-1 text-[1.0625rem]/5.5 font-semibold text-stone-50"}>{title}</h2>
          {trailing}
        </header>
      </div>

      <div className={"animate-in fade-in-0 duration-300"}>{children}</div>
    </>
  )
}
