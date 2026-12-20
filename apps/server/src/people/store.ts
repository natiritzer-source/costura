// People live in the personas table of DATA_DIR/costura.sqlite (once personas.json).
import { createCollectionStore } from '../store/collection.ts'
import { PERSON_DEFAULTS, type Person } from './model.ts'

export const createPeopleStore = (dir: string) =>
  createCollectionStore<Person>(dir, 'personas.json', 'people', PERSON_DEFAULTS)

export type PeopleStore = ReturnType<typeof createPeopleStore>
