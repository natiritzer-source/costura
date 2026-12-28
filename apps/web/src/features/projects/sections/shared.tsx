// What the sections of a project share (CO-87): their props, the card, and
// what a row says about having enough.
import { type ReactNode } from 'react'
import { card } from '../../../components/classes.ts'
import { num } from './numbers.ts'
import type { Project, ProjectInput } from '../types.ts'

export type Save = (change: (current: Project) => Partial<ProjectInput>) => void

export type SectionProps = {
  project: Project
  // Every project, this one included, for what is left of each item.
  projects: Project[]
  busy: boolean
  save: Save
}

export function Section({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className={`${card} space-y-4 p-5`} aria-label={title}>
      {children}
    </section>
  )
}

// One list inside «Materiales» (CO-106).
export function MaterialPart({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="space-y-3 border-t border-line pt-4" aria-label={title}>
      {children}
    </section>
  )
}

export // What the row says about having enough: missing, to buy, or what is left.
function Status({
  missing,
  toBuy,
  left,
  unit,
}: {
  missing: number | null
  toBuy: number | null
  left: number | null
  unit: string
}) {
  if (toBuy !== null)
    return (
      <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
        Por comprar{toBuy ? `: ${num(toBuy)} ${unit}` : ''}
      </p>
    )
  if (missing)
    return (
      <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
        Te faltan {num(missing)} {unit}
      </p>
    )
  if (missing === 0) return <p className="text-sm text-brand">Te alcanza</p>
  if (left !== null)
    return (
      <p className="text-sm text-muted">
        Quedan {num(left)} {unit}
      </p>
    )
  return null
}
