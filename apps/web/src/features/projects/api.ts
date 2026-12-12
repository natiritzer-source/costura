// Calls to the server's /api/projects.
import { useEffect, useState } from 'react'
import { collectionApi, toInput } from '../../lib/api.ts'
import { fabricRow, notionRow } from './rows.ts'
import { useItem } from '../../lib/useItem.ts'
import type { Project, ProjectInput } from './types.ts'

const projects = collectionApi<Project, ProjectInput>('/api/projects')
export const listProjects = projects.list
export const getProject = projects.get
export const createProject = projects.create
export const updateProject = projects.update
export const deleteProject = projects.remove

export const useProject = (id: string | undefined) => useItem(getProject, id)

// All projects, for «what is left» and «used in». Empty while loading or if it
// fails: the fabric still shows, just without what projects used.
export function useProjects(): Project[] {
  const [list, setList] = useState<Project[]>([])
  useEffect(() => {
    let active = true
    listProjects()
      .then((p) => active && setList(p))
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])
  return list
}

// Adds a fabric or notion just created to a project («Crear tela nueva» from the
// project). False if the project could not be updated.
export async function addToProject(
  projectId: string,
  kind: 'fabric' | 'notion',
  itemId: string,
) {
  try {
    const project = await getProject(projectId)
    if (!project) return false
    const option = project.status === 'idea'
    await updateProject(projectId, {
      ...toInput(project),
      ...(kind === 'fabric'
        ? {
            fabrics: [
              ...project.fabrics,
              fabricRow({ fabricId: itemId, option }),
            ],
          }
        : {
            notions: [
              ...project.notions,
              notionRow({ notionId: itemId, option }),
            ],
          }),
    })
    return true
  } catch {
    return false
  }
}
