import { fail, validator } from '../shared/validate.ts'
import { purchase } from '../projects/validate.ts'
import type { LooseInput } from './model.ts'

export const validateLooseInput = validator<LooseInput>((b) => {
  if (b.list !== 'task' && b.list !== 'purchase') fail('Lista: valor inválido.')
  // Checked like a project's purchase; the store gives it its id.
  const { id: _id, ...rest } = purchase({ ...b, id: 'suelta' })
  void _id
  return { ...rest, list: b.list as LooseInput['list'] }
}, 'la tarea o compra')
