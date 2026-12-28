import { pushFindKey, pushSubscribe, pushUnsubscribe } from "@/lib/api/db/api.push"

/** install: an iPhone only gets them once the game is on the home screen. */
export type PushState = "unsupported" | "install" | "denied" | "off" | "on"

const ON_KEY = "push-on"
const WORKER = "/sw.js"
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1)
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true

export async function findPushState(): Promise<PushState> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return isApple() && !isInstalled() ? "install" : "unsupported"
  }
  if (Notification.permission === "denied") return "denied"

  const worker = await navigator.serviceWorker.getRegistration(WORKER)
  const subscription = await worker?.pushManager.getSubscription()

  return subscription && localStorage.getItem(ON_KEY) ? "on" : "off"
}

/** The key comes as text, the browser wants its bytes. */
function bytesOf(key: string) {
  const text = atob(key.replace(/-/g, "+").replace(/_/g, "/"))

  return Uint8Array.from(text, (letter) => letter.charCodeAt(0))
}

/** Asks for permission the first time, so call it from a tap. */
export async function turnPushOn(): Promise<PushState> {
  if (await Notification.requestPermission() !== "granted") return findPushState()

  const { response } = await pushFindKey()
  const key = response?.payload?.public_key

  if (!key) return "unsupported"

  await navigator.serviceWorker.register(WORKER)

  const worker = await navigator.serviceWorker.ready
  const options = { userVisibleOnly: true, applicationServerKey: bytesOf(key) }
  const subscription = await worker.pushManager.subscribe(options).catch(async () => {
    // It was made with an older key.
    await (await worker.pushManager.getSubscription())?.unsubscribe()

    return worker.pushManager.subscribe(options)
  })
  const { keys } = subscription.toJSON()
  const { status } = await pushSubscribe({ endpoint: subscription.endpoint, p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" })

  if (status >= 400) throw new Error("The subscription was not saved")

  localStorage.setItem(ON_KEY, "1")

  return "on"
}

export async function turnPushOff(): Promise<PushState> {
  localStorage.removeItem(ON_KEY)

  const worker = await navigator.serviceWorker?.getRegistration(WORKER)
  const subscription = await worker?.pushManager.getSubscription()

  if (subscription) {
    await pushUnsubscribe(subscription.endpoint)
    await subscription.unsubscribe()
  }

  return "off"
}

/** Browsers change the address now and then, and somebody else may have signed in here. */
export async function keepPushAlive() {
  if (await findPushState() === "on") await turnPushOn()
}
