// The state of the automatic copies, and a button to make one now.
import { useEffect, useState } from 'react'
import { DatabaseBackup } from 'lucide-react'
import { request } from '../lib/api.ts'
import { buttonSecondary, card } from './classes.ts'
import { ErrorMessage } from './ui.tsx'

type Status = {
  dir: string
  last: string | null
  count: number
  error: string | null
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' })

export default function Backups() {
  const [status, setStatus] = useState<Status | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let active = true
    request<Status>('/api/backups')
      .then((s) => active && setStatus(s))
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [])

  async function copyNow() {
    setBusy(true)
    setError(null)
    setDone(false)
    try {
      const s = await request<Status>('/api/backups', { method: 'POST' })
      setStatus(s)
      setDone(!s.error)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      className={`${card} space-y-3 p-5`}
      aria-label="Copias de seguridad"
    >
      <h2 className="text-lg font-semibold">Copias de seguridad</h2>
      <p className="text-muted">
        Se hacen solas mientras la app está prendida, cuando algo cambió, con
        fotos y todo. Están en esta misma computadora: no te protegen si se
        rompe o la pierdes.
      </p>
      {status && (
        <p>
          {status.last
            ? `Última copia: ${when(status.last)}. ${status.count === 1 ? 'Hay 1 guardada' : `Hay ${status.count} guardadas`} en `
            : 'Todavía no hay copias. Van a estar en '}
          <code className="text-sm break-all">{status.dir}</code>
        </p>
      )}
      {(error ?? status?.error) && (
        <ErrorMessage>{error ?? status?.error}</ErrorMessage>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={buttonSecondary}
          onClick={copyNow}
          disabled={busy}
        >
          <DatabaseBackup className="size-5" aria-hidden />
          {busy ? 'Copiando…' : 'Hacer una copia ahora'}
        </button>
        <span role="status" className="text-sm text-muted">
          {done &&
            (status?.count ? 'Todo está copiado.' : 'Todavía no hay datos.')}
        </span>
      </div>
    </section>
  )
}
