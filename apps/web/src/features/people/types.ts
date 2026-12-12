// Copy of apps/server/src/people/model.ts: change both together.
export type Person = {
  id: string
  name: string
  isMe: boolean
  createdAt: string
  updatedAt: string
}
export type PersonInput = Omit<Person, 'id' | 'createdAt' | 'updatedAt'>
export const PERSON_DEFAULTS = { isMe: false } satisfies Partial<Person>
