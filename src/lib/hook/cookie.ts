export async function findCookie(name: string): Promise<string | undefined> {
  const { cookies } = await import("next/headers")

  return (await cookies()).get(name)?.value
}
