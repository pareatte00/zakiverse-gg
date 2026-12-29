import { challengeFindSets } from "@/lib/api/db/api.challenge"
import { useRemote } from "@/lib/hook/use-remote"
import { useMemo } from "react"

export const SETS = "sets"

/** The anime of each set of cards, by the code of its challenge. One that crosses anime is left out: the player finds that out. */
export function useSetAnime() {
  const { data } = useRemote(SETS, challengeFindSets)

  return useMemo(() => new Map((data?.sets ?? []).flatMap((set) => set.anime ? [ [ set.code, set.anime.title ] as const ] : [])), [ data ])
}
