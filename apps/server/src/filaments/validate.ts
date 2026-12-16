// Checks a filament sent by the browser.
import {
  common,
  date,
  fail,
  list,
  number,
  oneOf,
  text,
  validator,
} from '../shared/validate.ts'
import { DIAMETERS, MATERIALS, type FilamentInput } from './model.ts'

export const validateFilamentInput = validator<FilamentInput>((b) => {
  const shared = common(b)
  const brand = text(b.brand, 'Marca', 60)
  const material = oneOf(b.material, MATERIALS, 'Material')
  if (!shared.name && !brand && !shared.color && !material)
    fail('Escribe el nombre, la marca, el material o el color.')
  const colorHex = text(b.colorHex, 'Muestra de color', 7)
  if (colorHex && !/^#[0-9a-f]{6}$/i.test(colorHex))
    fail('Muestra de color: formato inválido.')
  const diameter = number(b.diameter, 'Diámetro', 0, 10, true)
  if (diameter !== null && !(DIAMETERS as readonly number[]).includes(diameter))
    fail('Diámetro: tiene que ser 1,75 o 2,85 mm.')
  return {
    ...shared,
    brand,
    material,
    colorHex: colorHex.toLowerCase(),
    diameter,
    netGrams: number(b.netGrams, 'Peso neto', 0, 20_000, true),
    spoolGrams: number(b.spoolGrams, 'Bobina vacía', 0, 5000, false),
    grams: number(b.grams, 'Gramos al cargarla', 0, 20_000, false),
    log: list(b.log, 'Registro de gramos', 1000, (r) => ({
      id: text(r.id, 'Entrada', 60, true),
      date: date(r.date, 'Fecha') || fail('Fecha: es obligatoria.'),
      kind:
        r.kind === 'added' || r.kind === 'used'
          ? r.kind
          : fail('Entrada: tipo inválido.'),
      grams:
        number(r.grams, 'Gramos de la entrada', 0, 20_000, true) ??
        fail('Gramos de la entrada: es obligatorio.'),
      note: text(r.note, 'Nota de la entrada', 200),
    })),
    nozzleTemp: text(b.nozzleTemp, 'Temperatura de boquilla', 20),
    bedTemp: text(b.bedTemp, 'Temperatura de cama', 20),
    openedAt: date(b.openedAt, 'Abierta el'),
    driedAt: date(b.driedAt, 'Secada el'),
  }
}, 'el filamento')
