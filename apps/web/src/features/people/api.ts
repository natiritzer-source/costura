// Calls to the server's /api/people.
import { collectionApi } from '../../lib/api.ts'
import type { Person, PersonInput } from './types.ts'

const people = collectionApi<Person, PersonInput>('/api/people')
export const listPeople = people.list
export const createPerson = people.create
