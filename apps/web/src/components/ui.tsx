// Small shared pieces. Plain Tailwind, minimal design on purpose.
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { buttonSecondary } from './classes.ts'

export function Page({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">{children}</main>
  )
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-800"
    >
      {children}
    </p>
  )
}

export function SourceTag({ source }: { source: 'suggested' | 'mine' }) {
  return source === 'suggested' ? (
    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
      sugerido
    </span>
  ) : (
    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-medium text-emerald-900">
      tuyo
    </span>
  )
}

export function MissingFabric() {
  return (
    <Page>
      <h1 className="text-2xl font-semibold">Esta tela no existe</h1>
      <p className="text-stone-600">Puede que la hayas eliminado.</p>
      <Link to="/telas" className={buttonSecondary}>
        Ir a Mis telas
      </Link>
    </Page>
  )
}
