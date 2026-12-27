import "server-only"

import { Env } from "@/lib/const/const.env"
import { type App, cert, getApps, initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

function adminApp(): App {
  const existing = getApps()[0]

  if (existing) return existing

  const { projectId } = Env.public.firebase

  // The SDK reads FIREBASE_AUTH_EMULATOR_HOST itself; the emulator needs no key.
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST) return initializeApp({ projectId })

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail: Env.firebaseClientEmail,
      privateKey:  Env.firebasePrivateKey?.replace(/\\n/g, "\n"),
    }),
  })
}

export function adminAuth() {
  return getAuth(adminApp())
}
