/* eslint-disable @next/next/no-img-element */
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

export function AdminRows({ children }: { children: ReactNode }) {
  return <ul className={"divide-y divide-zinc-800/60 rounded-xl border border-zinc-800/60 bg-zinc-900/60"}>{children}</ul>
}

interface AdminRowProps {
  href:   string
  title:  string
  note?:  ReactNode
  badge?: ReactNode
  image?: string | null
}

export function AdminRow({ href, title, note, badge, image }: AdminRowProps) {
  return (
    <li>
      <Link className={"flex items-center gap-3 px-4 py-3 transition-colors hover:bg-zinc-800/40"} href={href}>
        {image && <img alt={""} className={"h-14 w-10 shrink-0 rounded object-cover"} loading={"lazy"} src={image} />}

        <span className={"min-w-0 flex-1"}>
          <span className={"block truncate text-sm font-medium text-zinc-200"}>{title}</span>
          {note && <span className={"block truncate text-xs text-zinc-500"}>{note}</span>}
        </span>

        {badge}
        <ChevronRight className={"h-4 w-4 shrink-0 text-zinc-600"} />
      </Link>
    </li>
  )
}
