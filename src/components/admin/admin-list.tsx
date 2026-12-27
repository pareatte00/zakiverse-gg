"use client"

import { GameButton } from "@/components/game/game-button"
import { Input } from "@/components/ui/input"
import type { AdminList } from "@/lib/hook/use-admin-data"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { type ReactNode, useEffect, useState } from "react"

export function AdminSearch({ list, placeholder }: { list: AdminList<unknown>, placeholder: string }) {
  const { setFilters } = list
  const applied = list.filter("search")
  const [ value, setValue ] = useState(applied)

  useEffect(() => {
    if (value.trim() === applied) return

    const timer = setTimeout(() => setFilters({ search: value.trim() }), 300)

    return () => clearTimeout(timer)
  }, [ value, applied, setFilters ])

  return (
    <div className={"relative w-full max-w-sm"}>
      <Search className={"absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"} />

      <Input
        aria-label={placeholder}
        className={"h-10 border-zinc-700/60 bg-zinc-800/40 pl-9 text-sm text-zinc-200 placeholder:text-zinc-500"}
        maxLength={100}
        placeholder={placeholder}
        type={"search"}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  )
}

interface AdminSelectProps {
  label:    string
  value:    string
  options:  Array<{ value: string, label: string }>
  onChange: (value: string) => void
}

export function AdminSelect({ label, value, options, onChange }: AdminSelectProps) {
  return (
    <select
      aria-label={label}
      className={"h-10 max-w-full rounded-md border border-zinc-700/60 bg-zinc-900 px-3 text-sm text-zinc-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-500"}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  )
}

interface AdminListBodyProps {
  list:     AdminList<unknown>
  /** What one item is called, e.g. "card". */
  noun:     string
  plural?:  string
  skeleton: ReactNode
  children: ReactNode
}

export function AdminListBody({ list, noun, plural = `${noun}s`, skeleton, children }: AdminListBodyProps) {
  if (list.loading) return <div className={"mt-5"}>{skeleton}</div>

  if (list.failed) {
    return (
      <div className={"flex flex-col items-center gap-4 py-16"}>
        <p className={"text-sm text-zinc-400"}>Could not load the {plural}.</p>
        <GameButton variant={"ghost"} onClick={list.retry}>Try again</GameButton>
      </div>
    )
  }

  if (list.items.length === 0) {
    return <p className={"py-16 text-center text-sm text-zinc-500"}>No {plural} found.</p>
  }

  return (
    <>
      <div className={"mt-5"}>{children}</div>

      <div className={"mt-6 flex flex-wrap items-center justify-between gap-3"}>
        <p className={"text-xs text-zinc-500"}>{list.total.toLocaleString("en-US")} {list.total === 1 ? noun : plural}</p>

        {list.totalPages > 1 && (
          <div className={"flex items-center gap-2"}>
            <GameButton aria-label={"Previous page"} disabled={list.page <= 1} variant={"ghost"} onClick={() => list.setPage(list.page - 1)}>
              <ChevronLeft className={"h-4 w-4"} />
            </GameButton>

            <span className={"px-1 text-xs text-zinc-400"}>{list.page} / {list.totalPages}</span>

            <GameButton aria-label={"Next page"} disabled={list.page >= list.totalPages} variant={"ghost"} onClick={() => list.setPage(list.page + 1)}>
              <ChevronRight className={"h-4 w-4"} />
            </GameButton>
          </div>
        )}
      </div>
    </>
  )
}

export function RowsSkeleton() {
  return (
    <div className={"space-y-2"}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div className={"h-14 animate-pulse rounded-lg bg-zinc-800/40"} key={i} />
      ))}
    </div>
  )
}

export function GridSkeleton() {
  return (
    <div className={"grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4"}>
      {Array.from({ length: 10 }).map((_, i) => (
        <div className={"aspect-[2/3] animate-pulse rounded-xl bg-zinc-800/40"} key={i} />
      ))}
    </div>
  )
}
