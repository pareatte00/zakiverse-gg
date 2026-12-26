import type { HttpResponse } from "./api"

const IMAGE_LINK_INVALID = "IMG-001"

/** The API's own reason when it refused an image link, else the fallback. */
export function saveError(response: HttpResponse<unknown> | null, fallback: string): string {
  return response?.error?.code === IMAGE_LINK_INVALID ? response.error.message : fallback
}
