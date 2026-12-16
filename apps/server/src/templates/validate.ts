import { fail, text, validator } from '../shared/validate.ts'
import type { TaskTemplateInput } from './model.ts'

export const validateTemplateInput = validator<TaskTemplateInput>((b) => {
  if (!Array.isArray(b.tasks)) fail('Tareas: formato inválido.')
  const tasks = (b.tasks as unknown[])
    .map((t) => text(t, 'Tarea', 200))
    .filter(Boolean)
  if (!tasks.length) fail('Tareas: agrega al menos una.')
  if (tasks.length > 100) fail('Tareas: máximo 100.')
  return { name: text(b.name, 'Nombre', 80, true), tasks }
}, 'las tareas preestablecidas')
