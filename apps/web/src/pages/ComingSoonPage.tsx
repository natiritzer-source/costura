import { Link } from 'react-router-dom'
import { buttonSecondary, card } from '../components/classes.ts'
import type { Section } from '../components/sections.ts'
import { Page } from '../components/ui.tsx'

export default function ComingSoonPage({ section }: { section: Section }) {
  const Icon = section.icon
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">{section.label}</h1>
      <div
        className={`${card} flex flex-col items-center gap-4 px-6 py-12 text-center`}
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Icon className="size-7" aria-hidden />
        </span>
        <p className="text-lg font-medium">Próximamente</p>
        <p className="max-w-md text-muted">{section.soon}</p>
        <Link to="/telas" className={buttonSecondary}>
          Ir a Telas
        </Link>
      </div>
    </Page>
  )
}
