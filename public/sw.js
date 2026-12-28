// Shows the notifications of the game, also while it is closed.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

self.addEventListener("push", (event) => {
  const message = event.data?.json() ?? {}

  event.waitUntil(self.registration.showNotification(message.title ?? "Zakiverse", {
    body:  message.body,
    icon:  "/icon-192.png",
    badge: "/badge-96.png",
    image: message.image,
    tag:   message.tag,
    data:  { url: message.url ?? "/" },
  }))
})

self.addEventListener("notificationclick", (event) => {
  const { url } = event.notification.data

  event.notification.close()
  event.waitUntil((async () => {
    const [ open ] = await self.clients.matchAll({ type: "window", includeUncontrolled: true })

    if (!open) return self.clients.openWindow(url)

    await open.focus()
    // The page opens it without loading again.
    open.postMessage({ url })
  })())
})
