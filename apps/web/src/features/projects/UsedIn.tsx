// «Used in» rows for a fabric or notion page: what is left and which projects.
import { Link } from 'react-router-dom'
import type { Project } from './types.ts'

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 2 })

export function LeftText({
  total,
  used,
  unit,
}: {
  total: number | null
  used: number
  unit: string
}) {
  if (!used || total === null) return null
  const left = Math.max(0, total - used)
  const over = used - total
  return (
    <span className="block text-sm text-muted">
      Quedan {num(left)} de {num(total)} {unit}
      {over > 0 && ` (usaste ${num(used)})`}
    </span>
  )
}

export function UsedInList({
  projects,
}: {
  projects: Pick<Project, 'id' | 'title'>[]
}) {
  return (
    <ul className="space-y-1">
      {projects.map((p) => (
        <li key={p.id}>
          <Link to={`/proyectos/${p.id}`} className="text-brand underline">
            {p.title}
          </Link>
        </li>
      ))}
    </ul>
  )
}
