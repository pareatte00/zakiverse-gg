import { accountGetMe } from "@/lib/api/db/api.account"
import { authNative } from "@/lib/api/db/api.auth"
import { createSession } from "@/lib/auth/session"
import { Admin, Private } from "@/lib/const/const.url"
import { firebaseAuth } from "@/lib/firebase/client"
import { takeLoginReturn } from "@/lib/login-return"
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth"

const FAILED = "Authentication failed. Please try again."

export type SignInResult = { path: string } | { error: string }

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

  const returnTo = takeLoginReturn() ?? Private.Home

  if (returnTo !== Admin.Dashboard) return { path: returnTo }

  const { response, status } = await accountGetMe()

  return { path: status < 400 && response?.payload?.role === "super_admin" ? returnTo : Private.Home }
}
