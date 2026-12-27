"use server"

import { Cookie } from "@/lib/const/const.cookie"
import { adminAuth } from "@/lib/firebase/admin"
import { cookies } from "next/headers"

// The longest Firebase allows.
const SESSION_SECONDS = 60 * 60 * 24 * 14

/** Swaps a fresh Firebase ID token for the session cookie every API call is made with. */
export async function createSession(idToken: string): Promise<boolean> {
  try {
    const session = await adminAuth().createSessionCookie(idToken, { expiresIn: SESSION_SECONDS * 1000 })

    ;(await cookies()).set(Cookie.accessToken, session, {
      httpOnly: true,
      maxAge:   SESSION_SECONDS,
      path:     "/",
      sameSite: "lax",
      secure:   process.env.NODE_ENV === "production",
    })

    return true
  }
  catch (error) {
    console.error("Could not create the session", error)

    return false
  }
}

export async function clearSession() {
  (await cookies()).delete(Cookie.accessToken)
}
