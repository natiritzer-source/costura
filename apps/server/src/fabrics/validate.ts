// Checks a fabric sent by the browser. Returns a clean FabricInput or a message
// the web app can show as is (Spanish, like the interface).
import {
  common,
  composition,
  date,
  fail,
  list,
  number,
  oneOf,
  text,
  validator,
} from '../shared/validate.ts'
import {
  DRAPES,
  PRINTS,
  SCRAPS,
  SHEERNESS,
  STRUCTURES,
  type Ease,
  type FabricInput,
  type Source,
  type Suggestable,
  type Weight,
} from './model.ts'

export { FILE_ID } from '../shared/validate.ts'

const EASES: Ease[] = ['easy', 'medium', 'hard']
const SOURCES: Source[] = ['suggested', 'mine']
const WEIGHTS: Weight[] = ['light', 'medium', 'heavy']

function suggestable<T>(
  value: unknown,
  field: string,
  check: (v: unknown) => T,
): Suggestable<T> | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'object') return fail(`${field}: formato inválido.`)
  const v = value as { value?: unknown; source?: unknown }
  if (!SOURCES.includes(v.source as Source))
    return fail(`${field}: origen inválido.`)
  return { value: check(v.value), source: v.source as Source }
}

export const validateFabricInput = validator<FabricInput>((b) => {
  const shared = common(b)
  const type = text(b.type, 'Tipo', 60)
  // A quick fabric (CO-43) may have only its name.
  if (!type && !shared.name) fail('Escribe el nombre o elige el tipo.')
  return {
    ...shared,
    type,
    composition: composition(b.composition),
    meters: number(b.meters, 'Metros', 0, 1000, true),
    widthCm: number(b.widthCm, 'Ancho', 0, 1000, true),
    ease: suggestable(b.ease, 'Facilidad', (v) =>
      EASES.includes(v as Ease)
        ? (v as Ease)
        : fail('Facilidad: valor inválido.'),
    ),
    care: suggestable(b.care, 'Lavado', (v) => text(v, 'Lavado', 300)),
    shrinkage: suggestable(b.shrinkage, 'Encogimiento', (v) =>
      text(v, 'Encogimiento', 300),
    ),
    measuredShrinkage: number(
      b.measuredShrinkage,
      'Encogimiento medido',
      0,
      50,
      false,
    ),
    weight: oneOf(b.weight, WEIGHTS, 'Peso'),
    gsm: number(b.gsm, 'Gramos por m²', 0, 1000, true),
    structure: oneOf(b.structure, STRUCTURES, 'Tejido'),
    print: oneOf(b.print, PRINTS, 'Estampado'),
    stretchPercent: number(b.stretchPercent, 'Elasticidad', 0, 300, false),
    drape: oneOf(b.drape, DRAPES, 'Caída'),
    sheerness: oneOf(b.sheerness, SHEERNESS, 'Transparencia'),
    log: list(b.log, 'Registro de metros', 500, (r) => ({
      id: text(r.id, 'Entrada', 60, true),
      date: date(r.date, 'Fecha') || fail('Fecha: es obligatoria.'),
      kind:
        r.kind === 'added' || r.kind === 'used'
          ? r.kind
          : fail('Entrada: tipo inválido.'),
      meters:
        number(r.meters, 'Metros de la entrada', 0, 1000, true) ??
        fail('Metros de la entrada: es obligatorio.'),
      note: text(r.note, 'Nota de la entrada', 200),
    })),
    scrap: oneOf(b.scrap, SCRAPS, 'Retazo'),
    wish:
      b.wish === undefined
        ? false
        : typeof b.wish === 'boolean'
          ? b.wish
          : fail('Lista de deseos: valor inválido.'),
  }
}, 'la tela')
