// Calls to /api/task-templates (CO-33). Copy of the type in
// apps/server/src/templates/model.ts: change both together.
import { useCallback, useEffect, useState } from 'react'
import { collectionApi } from '../../lib/api.ts'

export type TaskTemplate = {
  id: string
  name: string
  tasks: string[]
  createdAt: string
  updatedAt: string
}
export type TaskTemplateInput = Pick<TaskTemplate, 'name' | 'tasks'>

const templates = collectionApi<TaskTemplate, TaskTemplateInput>(
  '/api/task-templates',
)
export const listTemplates = templates.list
export const createTemplate = templates.create
export const updateTemplate = templates.update
export const deleteTemplate = templates.remove

// The templates, and a way to read them again after a change.
export function useTemplates() {
  const [list, setList] = useState<TaskTemplate[]>([])
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(
    () =>
      listTemplates()
        .then((t) => {
          setList(t.sort((a, b) => a.name.localeCompare(b.name, 'es')))
          setError(null)
        })
        .catch((e: Error) => setError(e.message)),
    [],
  )
  useEffect(() => {
    void reload()
  }, [reload])
  return { templates: list, error, reload }
}
