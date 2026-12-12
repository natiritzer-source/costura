// Checks a project sent by the browser. Whether the people in `madeFor` exist is
// checked by the API, which can read them.
import {
  date,
  fail,
  list,
  number,
  oneOf,
  photos,
  tags,
  text,
  validator,
} from '../shared/validate.ts'
import { STATUSES, type ProjectInput } from './model.ts'

const id = (value: unknown, field: string) => text(value, field, 60, true)

export const validateProjectInput = validator<ProjectInput>((b) => {
  if (b.madeFor !== undefined && !Array.isArray(b.madeFor))
    fail('Para quién: formato inválido.')
  const madeFor = ((b.madeFor ?? []) as unknown[]).map((v) =>
    id(v, 'Para quién'),
  )
  if (madeFor.length > 10) fail('Para quién: máximo 10.')
  return {
    title: text(b.title, 'Título', 120, true),
    status: oneOf(b.status, STATUSES, 'Estado') ?? 'idea',
    description: text(b.description, 'Descripción', 5000),
    photos: photos(b.photos),
    startedAt: date(b.startedAt, 'Fecha de inicio'),
    deadline: date(b.deadline, 'Fecha límite'),
    finishedAt: date(b.finishedAt, 'Fecha de fin'),
    tags: tags(b.tags),
    madeFor: [...new Set(madeFor)],
    patterns: list(b.patterns, 'Patrones', 5, (r) => ({
      name: text(r.name, 'Patrón', 120, true),
      size: text(r.size, 'Talle', 40),
      notes: text(r.notes, 'Ajustes', 1000),
    })),
    fabrics: list(b.fabrics, 'Telas', 20, (r) => ({
      fabricId: id(r.fabricId, 'Tela'),
      use: text(r.use, 'Uso', 200),
      usedMeters: number(r.usedMeters, 'Metros usados', 0, 1000, false),
    })),
    notions: list(b.notions, 'Mercería', 40, (r) => ({
      notionId: id(r.notionId, 'Mercería'),
      usedAmount: number(r.usedAmount, 'Cantidad usada', 0, 100_000, false),
    })),
  }
}, 'el proyecto')
