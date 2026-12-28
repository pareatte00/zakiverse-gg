import { Admin } from "@/lib/const/const.url"

const KEY = "zakiverse_login_return"

// Only the admin side asks to come back after login; anything else is ignored
// so a crafted link cannot send a fresh login somewhere unexpected.
function isAllowed(path: string | null): path is string {
  return path === Admin.Dashboard || !!path?.startsWith(`${Admin.ConnectMcp}?request=`)
}

export function rememberLoginReturn(path: string | null) {
  if (isAllowed(path)) sessionStorage.setItem(KEY, path)
}

export function takeLoginReturn(): string | null {
  const path = sessionStorage.getItem(KEY)

  sessionStorage.removeItem(KEY)

  return isAllowed(path) ? path : null
}
