// Small shared pieces.
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { buttonSecondary } from './classes.ts'

export function Page({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
      {children}
    </main>
  )
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
    >
      {children}
    </p>
  )
}

export function SourceTag({ source }: { source: 'suggested' | 'mine' }) {
  return source === 'suggested' ? (
    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
      sugerido
    </span>
  ) : (
    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
      tuyo
    </span>
  )
}

export function MissingItem({
  title,
  to,
  label,
}: {
  title: string
  to: string
  label: string
}) {
  return (
    <Page>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-muted">Puede que la hayas eliminado.</p>
      <Link to={to} className={buttonSecondary}>
        {label}
      </Link>
    </Page>
  )
}

export const MissingFabric = () => (
  <MissingItem title="Esta tela no existe" to="/telas" label="Ir a Telas" />
)
