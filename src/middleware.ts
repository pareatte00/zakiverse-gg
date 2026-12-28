import { Cookie } from "@/lib/const/const.cookie"
import { Route } from "@/lib/const/const.url"
import { NextRequest, NextResponse } from "next/server"

export default function middleware(req: NextRequest) {
  const accessToken = req.cookies.get(Cookie.accessToken)?.value

  if (accessToken) {
    return NextResponse.next()
  }

  const url = req.nextUrl.clone()

  url.pathname = Route.Public.Login

  if (req.nextUrl.pathname === Route.Admin.ConnectMcp) {
    url.search = new URLSearchParams({ next: req.nextUrl.pathname + req.nextUrl.search }).toString()
  }
  else if (req.nextUrl.pathname.startsWith(Route.Admin.Dashboard)) {
    url.search = new URLSearchParams({ next: Route.Admin.Dashboard }).toString()
  }

  return NextResponse.redirect(url)
}

export const config = {
  matcher: [ "/((?!api|_next/static|_next/image|.*\\.png$|.*\\.svg$|.*\\.ico$|sw\\.js$|manifest\\.webmanifest$|login|packs/|sounds/|foil/|opening/).*)" ],
}
