"use client"

import type { HttpResponse } from "@/lib/api/db/api"
import { checkSession } from "@/lib/session"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

const PAGE_SIZE = 20

type Reply<T> = Promise<{ response: HttpResponse<T> | null, status: number }>

interface ListState<T> {
  key:        string
  items:      T[]
  total:      number
  totalPages: number
  failed:     boolean
}

export interface AdminList<T> {
  items:      T[]
  total:      number
  totalPages: number
  page:       number
  loading:    boolean
  failed:     boolean
  /** The current value of a filter in the address, or an empty string. */
  filter:     (name: string) => string
  /** Changes filters and goes back to page 1. An empty value removes one. */
  setFilters: (values: Record<string, string>) => void
  setPage:    (page: number) => void
  retry:      () => void
}

/**
 * One page of a list, with its page and filters kept in the address, so going
 * back from an item returns to the same place. `filters` are the query names the
 * page lets the admin change; `fixed` ones always apply.
 */
export function useAdminList<T, Q extends { page: number, page_size: number }>(
  find: (query: Q) => Reply<T[]>,
  { filters = [], fixed = {}}: { filters?: string[], fixed?: Record<string, string> } = {},
): AdminList<T> {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1)
  const query: Record<string, unknown> = { ...fixed, page, page_size: PAGE_SIZE }

  for (const name of filters) {
    const value = params.get(name)

    if (value) query[name] = value
  }

  const key = JSON.stringify(query)
  const [ state, setState ] = useState<ListState<T>>({ key: "", items: [], total: 0, totalPages: 1, failed: false })
  const [ attempt, setAttempt ] = useState(0)

  useEffect(() => {
    let current = true

    void find(JSON.parse(key) as Q).then(({ response, status }) => {
      if (!current) return

      checkSession(status)
      setState({
        key,
        items:      response?.payload ?? [],
        total:      response?.meta?.total_items ?? 0,
        totalPages: Math.max(1, response?.meta?.total_pages ?? 1),
        failed:     status >= 400,
      })
    })

    return () => {
      current = false
    }
  }, [ find, key, attempt ])

  const update = useCallback((values: Record<string, string>) => {
    const next = new URLSearchParams(window.location.search)

    for (const [ name, value ] of Object.entries(values)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }

    const search = next.toString()

    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false })
  }, [ router, pathname ])
  const setFilters = useCallback((values: Record<string, string>) => update({ ...values, page: "" }), [ update ])

  return {
    items:      state.items,
    total:      state.total,
    totalPages: state.totalPages,
    page,
    loading:    state.key !== key,
    failed:     state.failed,
    filter:     (name) => params.get(name) ?? "",
    setFilters,
    setPage:    (to) => update({ page: to > 1 ? String(to) : "" }),
    retry:      () => {
      setState((prev) => ({ ...prev, key: "" }))
      setAttempt((prev) => prev + 1)
    },
  }
}

export type AdminItem<T> = { state: "loading" | "missing" | "failed", item: null } | { state: "ready", item: T }

/** One item by id. */
export function useAdminItem<T>(find: (id: string) => Reply<T>, id: string): AdminItem<T> {
  const [ result, setResult ] = useState<AdminItem<T> & { id: string }>({ id: "", state: "loading", item: null })

  useEffect(() => {
    let current = true

    void find(id).then(({ response, status }) => {
      if (!current) return

      checkSession(status)

      if (status < 400 && response?.payload) setResult({ id, state: "ready", item: response.payload })
      // 400 is an id that is not one, from a mistyped link.
      else setResult({ id, state: status === 404 || status === 400 ? "missing" : "failed", item: null })
    })

    return () => {
      current = false
    }
  }, [ find, id ])

  return result.id === id ? result : { state: "loading", item: null }
}
