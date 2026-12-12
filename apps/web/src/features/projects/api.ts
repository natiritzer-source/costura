// Calls to the server's /api/projects.
import { useEffect, useState } from 'react'
import { collectionApi } from '../../lib/api.ts'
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
