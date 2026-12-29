"use client"

import { OpeningErrorBoundary } from "@/components/game/pack-opening-3d/error-boundary"
import type { PackOpening3DProps } from "@/components/game/pack-opening-3d/pack-opening-3d"
import { retry } from "@/components/game/pack-opening-3d/retry"
import { reportClientError } from "@/lib/api/client-error"
import type { PackArt } from "@/lib/api/db/api.pack"
import dynamic from "next/dynamic"
import { useState } from "react"

const TRIES = 2
const RETRY_MS = 800
const loadOpening = () => retry(() => import("@/components/game/pack-opening-3d/pack-opening-3d"))
const Opening = dynamic(() => loadOpening().then((all) => all.PackOpening3D), { ssr: false })

export function hasWebGL() {
  const gl = document.createElement("canvas").getContext("webgl2")

  gl?.getExtension("WEBGL_lose_context")?.loseContext()

  return !!gl
}

/** Gets the scene and the pack while the player still looks at it. */
export function preparePack(pack: PackArt) {
  void retry(() => import("@/components/game/pack-opening-3d/load")).then(({ prepare }) => prepare(pack)).catch(() => {})
  void loadOpening().catch(() => {})
}

const WATCH = "opening"

/** Tells our log when the page was loaded again in the middle of an opening, and if the phone did that by itself. */
export function watchOpening() {
  const leave = () => sessionStorage.setItem(WATCH, "left")

  sessionStorage.setItem(WATCH, "open")
  window.addEventListener("pagehide", leave)

  return () => {
    window.removeEventListener("pagehide", leave)
    sessionStorage.removeItem(WATCH)
  }
}

/** For a page that has just loaded. */
export function reportLostOpening() {
  const last = sessionStorage.getItem(WATCH)

  if (!last) return

  sessionStorage.removeItem(WATCH)
  void reportClientError("pack-opening-reload", last === "left" ? "The page was left or loaded again" : "The page died by itself").catch(() => {})
}

/** The 3D opening is big, so it is only loaded when a pack is. It gets a second try before the pack opens without it. */
export function LazyPackOpening3D({ onFail, ...props }: Omit<PackOpening3DProps, "onFail"> & { onFail: () => void }) {
  const [ tried, setTried ] = useState(0)

  function handleFail(reason: unknown) {
    const message = reason instanceof Error ? `${reason.message} ${reason.stack ?? ""}` : String(reason)

    console.warn("[pack-opening-3d]", reason)
    void reportClientError("pack-opening-3d", `try ${tried + 1}: ${message}`).catch(() => {})

    if (tried + 1 >= TRIES) return onFail()

    void import("@/components/game/pack-opening-3d/stage").then(({ forgetModel }) => forgetModel()).catch(() => {}).finally(() => setTimeout(() => setTried(tried + 1), RETRY_MS))
  }

  return (
    <OpeningErrorBoundary key={tried} onError={handleFail}>
      <Opening {...props} onFail={handleFail} />
    </OpeningErrorBoundary>
  )
}
