import { fail, text, validator } from '../shared/validate.ts'
import type { PersonInput } from './model.ts'

export const validatePersonInput = validator<PersonInput>(
  (b) => ({
    name: text(b.name, 'Nombre', 60, true),
    isMe:
      b.isMe === undefined
        ? false
        : typeof b.isMe === 'boolean'
          ? b.isMe
          : fail('«Soy yo»: valor inválido.'),
  }),
  'la persona',
)
