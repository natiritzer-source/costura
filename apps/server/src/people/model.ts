// Someone you sew for (you included). Medidas will add their measurements.
// The web app keeps a copy in apps/web/src/features/people/types.ts.
export type Person = {
  id: string
  name: string
  isMe: boolean
  createdAt: string
  updatedAt: string
}
export type PersonInput = Omit<Person, 'id' | 'createdAt' | 'updatedAt'>
export const PERSON_DEFAULTS = { isMe: false } satisfies Partial<Person>
