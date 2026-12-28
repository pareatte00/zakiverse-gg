import { Private } from "@/lib/const/const.url"
import { usePathname, useSearchParams } from "next/navigation"

/** True while a page over a profile is open, which has a bar of its own. */
export function useCovered() {
  const pathname = usePathname()

  return useSearchParams().has("view") && pathname.startsWith(Private.Profile)
}
