"use client"

import { AdminSidebar, AdminTopBar } from "@/components/admin/admin-sidebar"
import { UserProvider } from "@/components/provider/UserProvider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { Suspense } from "react"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <SidebarProvider>
        <AdminSidebar />

        <SidebarInset className={"min-w-0"}>
          <AdminTopBar />
          {/* The lists read their filters from the address, which Next only allows inside Suspense. */}
          <Suspense>{children}</Suspense>
        </SidebarInset>
      </SidebarProvider>

      <Toaster />
    </UserProvider>
  )
}
