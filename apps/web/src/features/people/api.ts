// Calls to the server's /api/people.
import { useEffect, useState } from 'react'
import { collectionApi } from '../../lib/api.ts'
import { useItem } from '../../lib/useItem.ts'
import type { Person, PersonInput } from './types.ts'

const people = collectionApi<Person, PersonInput>('/api/people')
export const listPeople = people.list
export const createPerson = people.create
export const getPerson = people.get
export const updatePerson = people.update
export const usePerson = (id: string | undefined) => useItem(getPerson, id)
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
    const person = await createPerson({
      name,
      kind: 'person',
      isMe: false,
      notes: '',
      size: '',
      sizeTable: null,
      takes: [],
    })
    setList((l) => [...l, person])
    return person
  }
  return { people: list, add }
}
