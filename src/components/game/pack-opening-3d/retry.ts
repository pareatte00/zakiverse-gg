/** Milliseconds before the second and the third try. */
const WAITS = [ 400, 1500 ]

/** Phones drop a download now and then. The next one mostly works. */
export async function retry<T>(load: () => Promise<T>): Promise<T> {
  for (const wait of WAITS) {
    try {
      return await load()
    }
    catch {
      await new Promise((resolve) => setTimeout(resolve, wait))
    }
  }

  return load()
}
