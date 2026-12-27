"use client"

import { GameButton } from "@/components/game/game-button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { rememberAdminLogin, signInWithGoogle } from "@/lib/auth/sign-in"
import { rememberLoginReturn } from "@/lib/login-return"
import { DiscordLogoIcon } from "@radix-ui/react-icons"
import { Shield } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

const DISCORD_AUTH_URL = `https://discord.com/oauth2/authorize?${new URLSearchParams({
  client_id:     process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID!,
  redirect_uri:  process.env.NEXT_PUBLIC_DISCORD_REDIRECT_URI!,
  response_type: "code",
  scope:         "identify email",
}).toString()}`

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
  const [ adminLogin, setAdminLogin ] = useState(false)
  const [ busy, setBusy ] = useState(false)
  const [ error, setError ] = useState("")

  function rememberChoices() {
    rememberLoginReturn(new URLSearchParams(window.location.search).get("next"))
    rememberAdminLogin(adminLogin)
  }

  async function handleGoogle() {
    rememberChoices()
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
      <div className={"mb-16 text-center"}>
        <h1 className={"text-4xl font-bold tracking-wider text-stone-100"}>
          ZAKIVERSE
        </h1>

        <p className={"mt-2 text-sm tracking-widest text-stone-500"}>
          Collect. Battle. Trade.
        </p>
      </div>

      {/* Sign-in buttons */}
      <GameButton asChild className={"w-full"} variant={"discord"}>
        <Link href={DISCORD_AUTH_URL} onClick={rememberChoices}>
          <DiscordLogoIcon className={"h-5 w-5"} />
          Login with Discord
        </Link>
      </GameButton>

      <GameButton
        className={"mt-4 w-full rounded-2xl bg-white text-stone-800 shadow-[0_4px_0_0_#a8a29e] hover:shadow-[0_4px_0_0_#a8a29e,0_8px_16px_rgba(255,255,255,0.12)]"}
        disabled={busy}
        type={"button"}
        onClick={() => void handleGoogle()}
      >
        <GoogleLogo />
        {busy ? "Signing in…" : "Continue with Google"}
      </GameButton>

      {error && <p className={"mt-5 text-center text-sm text-red-300"} role={"alert"}>{error}</p>}

      {/* Admin login checkbox */}
      <Label
        className={"mt-6 flex cursor-pointer items-center gap-2 text-sm font-normal text-stone-500 transition-colors hover:text-stone-400"}
        htmlFor={"admin-login"}
      >
        <Checkbox
          checked={adminLogin}
          className={"border-stone-600 bg-stone-800 data-[state=checked]:bg-amber-500 data-[state=checked]:text-stone-900"}
          id={"admin-login"}
          onCheckedChange={(checked) => setAdminLogin(checked === true)}
        />

        <Shield className={"h-3.5 w-3.5"} />
        Sign in to Admin Dashboard
      </Label>

      {/* Footer */}
      <p className={"mt-12 text-xs text-stone-600"}>
        By logging in, you agree to our terms of service.
      </p>
    </div>
  )
}
