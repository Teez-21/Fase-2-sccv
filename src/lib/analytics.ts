type Properties = Record<string, string | number | boolean>

export function track(event: string, properties: Properties): void {
  const enabled = import.meta.env.VITE_ANALYTICS_ENABLED !== 'false'
  if (!enabled) return
  const umami = (window as Window & { umami?: { track: (event: string, properties?: Properties) => void } }).umami
  if (umami) umami.track(event, properties)
  if (import.meta.env.DEV) console.debug(`[analítica] ${event}`, properties)
}
