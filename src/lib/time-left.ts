/** "3d 4h" or "5h 12m" until a moment, never less than a minute. */
export function timeLeft(date: string) {
  const minutes = Math.max(1, Math.ceil((new Date(date).getTime() - Date.now()) / 60000))

  if (minutes > 24 * 60) return `${Math.floor(minutes / 1440)}d ${Math.floor(minutes % 1440 / 60)}h`

  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`
}
