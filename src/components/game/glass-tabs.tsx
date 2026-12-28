import { cn } from "@/lib/utils"

interface GlassTabsProps<T extends string> {
  tabs:     { value: T, label: string, count?: number, isAlert?: boolean }[]
  value:    T
  onChange: (value: T) => void
}

/** A switch between a few lists. An alert count is red, for things that wait for an answer. */
export function GlassTabs<T extends string>({ tabs, value, onChange }: GlassTabsProps<T>) {
  return (
    <div className={"flex shrink-0 rounded-full bg-black/30 p-1"}>
      {tabs.map((tab) => (
        <button aria-pressed={value === tab.value} className={cn("flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-transparent text-[0.9375rem]/5 font-semibold text-stone-300", value === tab.value && "glass-island-thumb text-stone-50")} key={tab.value} type={"button"} onClick={() => onChange(tab.value)}>
          {tab.label}
          {!!tab.count && <span className={cn("tabular-nums", tab.isAlert ? "flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white" : "text-stone-400")}>{tab.count}</span>}
        </button>
      ))}
    </div>
  )
}
