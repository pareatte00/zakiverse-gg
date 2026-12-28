"use client"

import { SessionExpiredModal } from "@/components/session-expired-modal"
import { accountGetMe, type AccountMePayload } from "@/lib/api/db/api.account"
import { accountBalanceGet } from "@/lib/api/db/api.account-balance"
import { clearRemote } from "@/lib/hook/use-remote"
import { checkSession } from "@/lib/session"
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"

interface UserContextValue {
  user:    AccountMePayload | null
  loading: boolean
  /** null until it is loaded. */
  coin:    number | null
  /** For answers that already carry the new balance, such as a pull. */
  setCoin: (coin: number) => void
  /** After the player chose a name. */
  setName: (name: string) => void
}

export const UserContext = createContext<UserContextValue>({ user: null, loading: true, coin: null, setCoin: () => {}, setName: () => {} })

export function UserProvider({ children }: { children: ReactNode }) {
  const [ user, setUser ] = useState<AccountMePayload | null>(null)
  const [ loading, setLoading ] = useState(true)
  const [ coin, setCoin ] = useState<number | null>(null)
  const setName = useCallback((username: string) => setUser((current) => current && { ...current, username, is_name_chosen: true }), [])

  useEffect(() => {
    void accountGetMe().then(({ response, status }) => {
      checkSession(status)

      if (status < 400 && response?.payload) {
        setUser(response.payload)
      }
    }).finally(() => setLoading(false))

    void accountBalanceGet().then(({ response }) => {
      const loaded = response?.payload?.coin

      // A claim or pull may have answered first, and its number is the newer one.
      if (loaded !== undefined) setCoin((current) => current ?? loaded)
    })
  }, [])

  // The next player on this phone must not see anything of this one.
  useEffect(() => clearRemote, [])

  return (
    <UserContext value={{ user, loading, coin, setCoin, setName }}>
      {children}
      <SessionExpiredModal />
    </UserContext>
  )
}

export function useUser() {
  return useContext(UserContext)
}
