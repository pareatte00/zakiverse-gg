import { Private } from "@/lib/const/const.url"
import { usePathname, useSearchParams } from "next/navigation"

/** These pages open over any tab. */
const COMBINE_VIEWS = [ "sets", "combine" ]

/** True while a page over a profile or the collection is open, which has a bar of its own. */
export function useCovered() {
  const pathname = usePathname()
  const view = useSearchParams().get("view")

  return view !== null && (pathname.startsWith(Private.Profile) || COMBINE_VIEWS.includes(view))
}
