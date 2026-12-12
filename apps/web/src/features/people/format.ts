import type { Person } from './types.ts'

// «Ana, Mamá» for a list of person ids; people that no longer exist are skipped.
export const peopleText = (ids: string[], people: Person[]) =>
  ids
    .map((id) => people.find((p) => p.id === id)?.name)
    .filter(Boolean)
    .join(', ')
