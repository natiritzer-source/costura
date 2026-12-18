// Checks a wish sent by the browser.
import { linked } from '../projects/validate.ts'
import { fail, number, oneOf, text, validator } from '../shared/validate.ts'
import { WISH_KINDS, type WishInput } from './model.ts'

export const validateWishInput = validator<WishInput>(
  (b) => ({
    kind:
      oneOf(b.kind, WISH_KINDS, 'Tipo') ?? fail('Tipo: elige uno de la lista.'),
    name: text(b.name, 'Nombre', 120, true),
    ...linked(b, 'Link de compra'),
    bought:
      b.bought === undefined
        ? false
        : typeof b.bought === 'boolean'
          ? b.bought
          : fail('Comprada: valor inválido.'),
    quantity: number(b.quantity, 'Cantidad', 0, 100_000, false),
  }),
  'el deseo',
)
