import { accountGetMe } from "@/lib/api/db/api.account"
import { authDiscord, authNative } from "@/lib/api/db/api.auth"
import { createSession } from "@/lib/auth/session"
import { Admin, Private } from "@/lib/const/const.url"
import { firebaseAuth } from "@/lib/firebase/client"
import { takeLoginReturn } from "@/lib/login-return"
import { GoogleAuthProvider, signInWithCustomToken, signInWithPopup } from "firebase/auth"

const ADMIN_LOGIN_KEY = "zakiverse_admin_login"
const FAILED = "Authentication failed. Please try again."

export type SignInResult = { path: string } | { error: string }

/** Remembers, across the trip to Discord, that the admin dashboard was asked for. */
export function rememberAdminLogin(wanted: boolean) {
  if (wanted) localStorage.setItem(ADMIN_LOGIN_KEY, "1")
  else localStorage.removeItem(ADMIN_LOGIN_KEY)
}

/** Firebase has no Discord sign-in, so the API checks Discord and vouches for the player. */
export async function signInWithDiscordCode(code: string): Promise<SignInResult> {
  const { response, status } = await authDiscord({ code })

  if (status >= 400 || !response?.payload) return { error: response?.error?.message ?? FAILED }

  const { user } = await signInWithCustomToken(firebaseAuth(), response.payload.custom_token_id)

  return finish(await user.getIdToken())
}

/** Null means the player closed the Google window. */
export async function signInWithGoogle(): Promise<SignInResult | null> {
  let idToken: string

  try {
    const { user } = await signInWithPopup(firebaseAuth(), new GoogleAuthProvider())

    idToken = await user.getIdToken()
  }
  catch (error) {
    const code = (error as { code?: string }).code

    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return null

    console.error("Google sign-in failed", code ?? error)

    if (code === "auth/popup-blocked") return { error: "Your browser blocked the Google window. Allow pop-ups and try again." }
    if (code === "auth/unauthorized-domain") return { error: "This address is not allowed to use Google sign-in yet." }

    return { error: "Google sign-in failed. Please try again." }
  }

  const { response, status } = await authNative({ token_id: idToken })

  if (status >= 400) return { error: response?.error?.message ?? FAILED }

  return finish(idToken)
}

async function finish(idToken: string): Promise<SignInResult> {
  if (!await createSession(idToken)) return { error: FAILED }

  const wantsAdmin = localStorage.getItem(ADMIN_LOGIN_KEY)
  const returnTo = takeLoginReturn()

  localStorage.removeItem(ADMIN_LOGIN_KEY)

  if (returnTo) return { path: returnTo }
  if (!wantsAdmin) return { path: Private.Home }

  const { response, status } = await accountGetMe()

  return status < 400 && response?.payload?.role === "super_admin"
    ? { path: Admin.Dashboard }
    : { error: "You do not have admin access." }
}
