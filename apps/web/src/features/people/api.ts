// Calls to the server's /api/people.
import { useEffect, useState } from 'react'
import { collectionApi } from '../../lib/api.ts'
import type { Person, PersonInput } from './types.ts'

const people = collectionApi<Person, PersonInput>('/api/people')
export const listPeople = people.list
export const createPerson = people.create
export const deletePerson = people.remove

// Everyone you sew for, with a way to add one. Empty while loading.
export function usePeople() {
  const [list, setList] = useState<Person[]>([])
  useEffect(() => {
    let active = true
    listPeople()
      .then((p) => active && setList(p))
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])
  const add = async (name: string) => {
    const person = await createPerson({ name, isMe: false, notes: '', takes: [] })
    setList((l) => [...l, person])
    return person
  }
  return { people: list, add }
}
