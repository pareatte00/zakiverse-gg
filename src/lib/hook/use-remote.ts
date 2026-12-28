import type { HttpResponse } from "@/lib/api/db/api"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"

const store = new Map<string, unknown>()
/** Counts the changes made here, so an answer that is older than one is not used. */
const versions = new Map<string, number>()
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => listeners.delete(listener)
}

export const getRemote = <T>(key: string) => store.get(key) as T | undefined

export function setRemote<T>(key: string, value: T) {
  versions.set(key, (versions.get(key) ?? 0) + 1)
  store.set(key, value)
  tell()
}

/** Forgets everything, for when somebody signs out. */
export function clearRemote() {
  store.clear()
  tell()
}

type Load<T> = () => Promise<{ response: HttpResponse<T> | null, status: number }>

/** Something from the API that several places show. What was loaded before is there at once, and is asked for again. */
export function useRemote<T>(key: string, load: Load<T>) {
  const loadRef = useRef(load)
  const [ failed, setFailed ] = useState(false)
  const data = useSyncExternalStore(subscribe, () => getRemote<T>(key), () => undefined)

  useEffect(() => {
    loadRef.current = load
  })

  const reload = useCallback(async () => {
    const version = versions.get(key)
    const answer = await loadRef.current().catch(() => null)
    const payload = answer?.response?.payload

    setFailed(payload === undefined || payload === null)
    if (payload === undefined || payload === null || versions.get(key) !== version) return

    store.set(key, payload)
    tell()
  }, [ key ])

  useEffect(() => void reload(), [ reload ])

  return { data, failed: failed && data === undefined, reload }
}
