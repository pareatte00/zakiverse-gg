import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import Link from "next/link"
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
        <Skeleton className={"h-8 w-48"} />
        <Skeleton className={"mt-6 h-64"} />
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
      <h2 className={"mb-3 text-sm font-semibold"}>{title}</h2>
      {children}
    </section>
  )
}

export function AdminFields({ fields }: { fields: Array<[label: string, value: ReactNode]> }) {
  return (
    <Card className={"overflow-hidden"}>
      <Table className={"table-fixed"}>
        <TableBody>
          {fields.map(([ label, value ], i) => (
            <TableRow key={i}>
              <TableHead className={"h-auto w-32 break-words py-2.5 align-top font-normal sm:w-48"} scope={"row"}>{label}</TableHead>
              <TableCell className={"break-words py-2.5"}>{value}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}

/** A link in running text or a field; an address of another site opens in a new tab. */
export function AdminLink({ href, label = href }: { href: string, label?: string }) {
  return (
    <Button asChild className={"inline h-auto whitespace-normal break-words p-0 font-normal"} variant={"link"}>
      {href.startsWith("/")
        ? <Link href={href}>{label}</Link>
        : <a href={href} rel={"noreferrer"} target={"_blank"}>{label}</a>}
    </Button>
  )
}

export function AdminId({ id }: { id: string }) {
  return <code className={"break-all text-xs text-muted-foreground"}>{id}</code>
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <Badge className={cn("shrink-0", active && "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/10")} variant={"secondary"}>
      {active ? "Active" : "Off"}
    </Badge>
  )
}
