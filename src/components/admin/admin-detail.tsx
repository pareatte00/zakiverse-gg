import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

const DATE_TIME: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }

export function formatDateTime(value: string | null): string {
  return value ? new Date(value).toLocaleString("en-US", DATE_TIME) : "Not set"
}

interface AdminPlaceholderProps {
  state: "loading" | "missing" | "failed"
  noun:  string
  back:  { href: string, label: string }
}

/** A detail page before, or without, its item. */
export function AdminPlaceholder({ state, noun, back }: AdminPlaceholderProps) {
  if (state === "loading") {
    return (
      <div className={"p-4 sm:p-8"}>
        <div className={"h-8 w-48 animate-pulse rounded-lg bg-zinc-800/40"} />
        <div className={"mt-6 h-64 animate-pulse rounded-xl bg-zinc-800/40"} />
      </div>
    )
  }

  return (
    <div className={"p-4 sm:p-8"}>
      <AdminPageHeader
        back={back}
        description={state === "missing" ? "It may have been deleted. The change history shows who did it." : "Reload the page to try again."}
        title={state === "missing" ? `This ${noun} does not exist` : `Could not load this ${noun}`}
      />
    </div>
  )
}

export function AdminSection({ title, children, className }: { title: string, children: ReactNode, className?: string }) {
  return (
    <section className={cn("mt-8", className)}>
      <h2 className={"mb-3 text-sm font-semibold text-zinc-300"}>{title}</h2>
      {children}
    </section>
  )
}

export function AdminFields({ fields }: { fields: Array<[label: string, value: ReactNode]> }) {
  return (
    <dl className={"divide-y divide-zinc-800/60 rounded-xl border border-zinc-800/60 bg-zinc-900/60 text-sm"}>
      {fields.map(([ label, value ]) => (
        <div className={"grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 px-4 py-2.5"} key={label}>
          <dt className={"text-zinc-500"}>{label}</dt>
          <dd className={"min-w-0 break-words text-zinc-200"}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function AdminLink({ href, label = href }: { href: string, label?: string }) {
  return <a className={"break-all text-amber-400 hover:underline"} href={href} rel={"noreferrer"} target={"_blank"}>{label}</a>
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", active ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-700/30 text-zinc-400")}>
      {active ? "Active" : "Off"}
    </span>
  )
}
