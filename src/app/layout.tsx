import { ThemeProvider } from "@/components/provider/ThemeProvider"
import type { Metadata, Viewport } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getLocale } from "next-intl/server"
import { Outfit } from "next/font/google"
import localFont from "next/font/local"
import "./globals.css"

const outfit = Outfit({
  variable: "--font-outfit",
  subsets:  [ "latin" ],
})
// Our own letters, drawn by design/font/make_font.py
const zakiBlock = localFont({ src: "./fonts/ZakiBlock.woff2", variable: "--font-zaki" })

export const metadata: Metadata = {
  title:       "Zakiverse",
  description: "Open packs and collect anime cards",
  appleWebApp: { capable: true, title: "Zakiverse", statusBarStyle: "black-translucent" },
  icons:       { apple: "/icon-180.png" },
}

// The page reaches under the notch and the home bar; --safe-top and --safe-bottom keep the bars clear of them.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor:  "#0c0a09",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getLocale()

  return (
    <html suppressHydrationWarning lang={locale}>
      <body
        className={`${outfit.variable} ${zakiBlock.variable} antialiased`}
      >
        <NextIntlClientProvider locale={locale}>
          <ThemeProvider
            disableTransitionOnChange
            enableSystem
            attribute={"class"}
            defaultTheme={"dark"}
          >
            {children}
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
