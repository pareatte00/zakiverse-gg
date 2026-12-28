import { LoadMore } from "@/components/game/load-more"
import { useState } from "react"

const STEP = 60

/**
 * Draws a long list a part at a time. room is how many items to draw now, more
 * goes after them. A new resetKey starts again at the top.
 */
export function useSteps(total: number, resetKey: string) {
  const [ state, setState ] = useState({ key: resetKey, page: 1 })
  const page = state.key === resetKey ? state.page : 1
  const room = page * STEP

  async function next() {
    setState({ key: resetKey, page: page + 1 })

    return true
  }

  return { room, more: total > room && <LoadMore key={resetKey} page={page} onLoad={next} /> }
}
