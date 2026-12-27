"use client"

import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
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
    <InputGroup className={"h-10 w-full max-w-sm"}>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>

      <InputGroupInput
        aria-label={placeholder}
        maxLength={100}
        placeholder={placeholder}
        type={"search"}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </InputGroup>
  )
}

interface AdminSelectProps {
  label:    string
  value:    string
  options:  Array<{ value: string, label: string }>
  onChange: (value: string) => void
}

// The value of the "All" option: a select item cannot have an empty one.
const ALL = "all"

export function AdminSelect({ label, value, options, onChange }: AdminSelectProps) {
  return (
    <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? "" : next)}>
      <SelectTrigger aria-label={label} className={"w-auto max-w-full gap-2"}>
        <SelectValue />
      </SelectTrigger>

      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value || ALL}>{option.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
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
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Could not load the {plural}</EmptyTitle>
        </EmptyHeader>

        <EmptyContent>
          <Button variant={"outline"} onClick={list.retry}>Try again</Button>
        </EmptyContent>
      </Empty>
    )
  }

  if (list.items.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyDescription>No {plural} found.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <>
      <div className={"mt-5"}>{children}</div>

      <div className={"mt-6 flex flex-wrap items-center justify-between gap-3"}>
        <p className={"text-xs text-muted-foreground"}>{list.total.toLocaleString("en-US")} {list.total === 1 ? noun : plural}</p>

        {list.totalPages > 1 && (
          <Pagination className={"mx-0 w-auto"}>
            <PaginationContent>
              <PaginationItem>
                <Button aria-label={"Previous page"} disabled={list.page <= 1} size={"icon"} variant={"outline"} onClick={() => list.setPage(list.page - 1)}>
                  <ChevronLeft />
                </Button>
              </PaginationItem>

              <PaginationItem className={"px-2 text-xs text-muted-foreground"}>{list.page} / {list.totalPages}</PaginationItem>

              <PaginationItem>
                <Button aria-label={"Next page"} disabled={list.page >= list.totalPages} size={"icon"} variant={"outline"} onClick={() => list.setPage(list.page + 1)}>
                  <ChevronRight />
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </>
  )
}

export function RowsSkeleton() {
  return (
    <div className={"space-y-2"}>
      {Array.from({ length: 6 }).map((_, i) => <Skeleton className={"h-14"} key={i} />)}
    </div>
  )
}

export function GridSkeleton() {
  return (
    <div className={"grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4"}>
      {Array.from({ length: 10 }).map((_, i) => <Skeleton className={"aspect-[2/3]"} key={i} />)}
    </div>
  )
}
