import { Shirt } from 'lucide-react'
import ItemCard from '../../components/ItemCard.tsx'
import { peopleText } from '../people/format.ts'
import type { Person } from '../people/types.ts'
import { STATUS_LABELS } from './statuses.ts'
import type { Project } from './types.ts'

const day = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

export default function ProjectCard({
  project,
  people,
  view,
}: {
  project: Project
  people: Person[]
  view: 'list' | 'grid'
}) {
  const forWhom = peopleText(project.madeFor, people)
  return (
    <ItemCard
      to={`/proyectos/${project.id}`}
      title={project.title}
      lines={[
        forWhom ? `Para ${forWhom}` : '',
        project.patterns.map((p) => p.name).join(', '),
        project.deadline && project.status !== 'done'
          ? `Para el ${day(project.deadline)}`
          : '',
      ]}
      badge={STATUS_LABELS[project.status]}
      photo={project.photos[0]}
      icon={Shirt}
      view={view}
    />
  )
}
