import { fail, number, text, validator } from '../shared/validate.ts'
import type { CollectionInput } from './model.ts'

export const validateCollectionInput = validator<CollectionInput>(
  (b) => ({
    name: text(b.name, 'Nombre', 60, true),
    order: number(b.order, 'Orden', -100_000, 100_000, false) ?? 0,
    hidden:
      b.hidden === undefined
        ? false
        : typeof b.hidden === 'boolean'
          ? b.hidden
          : fail('Oculta: valor inválido.'),
  }),
  'la colección',
)
