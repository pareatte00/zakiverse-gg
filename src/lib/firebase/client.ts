import { Env } from "@/lib/const/const.env"
import { getApp, getApps, initializeApp } from "firebase/app"
import { type Auth, browserPopupRedirectResolver, connectAuthEmulator, inMemoryPersistence, initializeAuth } from "firebase/auth"

let auth: Auth | undefined

/**
 * Firebase is only used to sign in: the session lives in our own httpOnly cookie,
 * so nothing is kept in the browser. Created on first use, because client
 * components are also rendered on the server, where there is nothing to sign in.
 */
export function firebaseAuth(): Auth {
  if (auth) return auth

  const { authEmulatorUrl, ...config } = Env.public.firebase
  const app = getApps().length ? getApp() : initializeApp(config)

  auth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver })
  if (authEmulatorUrl) connectAuthEmulator(auth, authEmulatorUrl, { disableWarnings: true })

  return auth
}
