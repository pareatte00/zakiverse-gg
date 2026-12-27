"use client"

import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { UserProvider } from "@/components/provider/UserProvider"
import { Toaster } from "@/components/ui/sonner"
import { Suspense } from "react"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <div className={"flex h-dvh flex-col bg-zinc-950 md:flex-row"}>
        <AdminSidebar />

        {/* The lists read their filters from the address, which Next only allows inside Suspense. */}
        <main className={"min-w-0 flex-1 overflow-y-auto overflow-x-hidden"}>
          <Suspense>{children}</Suspense>
        </main>
      </div>

      <Toaster />
    </UserProvider>
  )
}
