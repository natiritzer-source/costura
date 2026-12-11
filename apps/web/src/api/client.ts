// Calls to the platform's own server. Same origin: Vite proxies /api in development.
export type Health = { status: 'ok'; version: string; time: string }

export async function getHealth(signal?: AbortSignal): Promise<Health> {
  const res = await fetch('/api/health', { signal })
  if (!res.ok) throw new Error(`Server answered ${res.status}`)
  return res.json() as Promise<Health>
}
