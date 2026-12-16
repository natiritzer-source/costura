// Tasks you reuse in many projects (CO-33). The web app keeps a copy in
// apps/web/src/features/projects/templates.ts: change both together.
export type TaskTemplate = {
  id: string
  name: string
  tasks: string[]
  createdAt: string
  updatedAt: string
}
export type TaskTemplateInput = Omit<
  TaskTemplate,
  'id' | 'createdAt' | 'updatedAt'
>
