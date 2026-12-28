// Everything a project is made with, in one card (CO-106): its lists one below
// the other and, at the end, what they cost. You can add to them without
// editing the project (CO-107).
import type { ReactNode } from 'react'
import { ErrorMessage } from '../../../components/ui.tsx'
import { AddingContext } from '../editing.ts'
import type { Project } from '../types.ts'
import { Section } from './shared.tsx'

export default function Materials({
  project,
  cost,
  error,
  children,
}: {
  project: Project
  cost: ReactNode
  // What went wrong adding something while seeing the project.
  error: string | null
  children: ReactNode
}) {
  // The lists this kind of project shows: the others keep what they had.
  const lists =
    project.craft === 'print3d'
      ? [project.filaments, project.others]
      : [project.fabrics, project.notions, project.others]
  return (
    <Section title="Materiales">
      <h2 className="text-lg font-semibold">Materiales</h2>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <AddingContext value={true}>{children}</AddingContext>
      {lists.some((l) => l.length > 0) && cost}
    </Section>
  )
}
