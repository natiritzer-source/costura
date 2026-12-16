import ItemCard from '../../components/ItemCard.tsx'
import { peopleText } from '../people/format.ts'
import type { Person } from '../people/types.ts'
import { CRAFT_ICONS } from './crafts.ts'
import { statusLabel } from './statuses.ts'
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
        [...project.patterns, ...project.models].map((p) => p.name).join(', '),
        project.deadline && project.status !== 'done'
          ? `Para el ${day(project.deadline)}`
          : '',
      ]}
      badge={statusLabel(project.status, project.craft)}
      photo={project.photos[0]}
      icon={CRAFT_ICONS[project.craft]}
      view={view}
    />
  )
}
