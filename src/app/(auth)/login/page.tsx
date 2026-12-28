"use client"

import { GameButton } from "@/components/game/game-button"
import { signInWithGoogle } from "@/lib/auth/sign-in"
import { rememberLoginReturn } from "@/lib/login-return"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"

function GoogleLogo() {
  return (
    <svg aria-hidden className={"h-5 w-5"} viewBox={"0 0 24 24"}>
      <path d={"M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"} fill={"#4285F4"} />
      <path d={"M12 24c3.2 0 6-1.1 8-2.9l-3.9-3a7.2 7.2 0 0 1-10.8-3.8h-4v3.1A12 12 0 0 0 12 24Z"} fill={"#34A853"} />
      <path d={"M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"} fill={"#FBBC05"} />
      <path d={"M12 4.8c1.8 0 3.4.6 4.6 1.8L20 3.1A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z"} fill={"#EA4335"} />
    </svg>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const [ busy, setBusy ] = useState(false)
  const [ error, setError ] = useState("")

  async function handleGoogle() {
    rememberLoginReturn(new URLSearchParams(window.location.search).get("next"))
    setError("")
    setBusy(true)

    try {
      const result = await signInWithGoogle()

      if (result && "path" in result) {
        router.replace(result.path)

        return
      }

      if (result) setError(result.error)
    }
    catch {
      setError("Something went wrong. Please try again.")
    }

    setBusy(false)
  }

  return (
    <div className={"flex min-h-screen flex-col items-center justify-center px-8"}>
      {/* Title */}
      <div className={"mb-16 flex flex-col items-center text-center"}>
        <Image priority alt={""} className={"mb-6"} draggable={false} height={112} src={"/logo.svg"} width={112} />

        <h1 className={"text-4xl font-bold tracking-wider text-stone-100"}>
          ZAKIVERSE
        </h1>

        <p className={"mt-2 text-[0.9375rem]/5 tracking-widest text-stone-400"}>
          Collect. Level up. Show off.
        </p>
      </div>

      {/* Sign-in button */}
      <GameButton
        className={"w-full bg-white text-stone-800 shadow-[0_4px_0_0_#a8a29e] hover:shadow-[0_4px_0_0_#a8a29e,0_8px_16px_rgba(255,255,255,0.12)]"}
        disabled={busy}
        type={"button"}
        onClick={() => void handleGoogle()}
      >
        <GoogleLogo />
        {busy ? "Signing in…" : "Continue with Google"}
      </GameButton>

      {error && <p className={"mt-5 text-center text-[0.9375rem]/5 text-red-300"} role={"alert"}>{error}</p>}

      {/* Footer */}
      <p className={"mt-12 text-[0.8125rem]/4.5 text-stone-400"}>
        By logging in, you agree to our terms of service.
      </p>
    </div>
  )
}
