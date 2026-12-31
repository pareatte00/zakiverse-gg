import { cn } from "@/lib/utils"

/** One colour for each series in turn, all light enough for the dark letter. */
const COLORS = [
  "from-amber-200 to-amber-500",
  "from-violet-300 to-violet-500",
  "from-emerald-200 to-emerald-500",
  "from-sky-200 to-sky-500",
  "from-rose-200 to-rose-400",
  "from-orange-200 to-orange-500",
]

/** The letter of a pool that is called "Series A", null for any other pool. */
export const seriesOf = (pool: string) => /^Series ([A-Z])$/.exec(pool)?.[1] ?? null

export const colorOf = (series: string) => COLORS[(series.charCodeAt(0) - 65) % COLORS.length]

/** The letter of a series, in the place of the pack icon. The text beside it names the series for screen readers. */
export function SeriesTile({ series, className }: { series: string, className?: string }) {
  return <span aria-hidden className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b text-[1.375rem] leading-none text-stone-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]", colorOf(series), className)} style={{ fontFamily: "var(--font-zaki)" }}>{series}</span>
}
