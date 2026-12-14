// What the app knows about fibers, and how to find a fabric type (the weave; they
// are all in fabricTypes.ts). The suggestions are general rules of thumb for beginners, always shown as suggestions.
import { FABRIC_TYPES } from './fabricTypes.ts'
import type { Weight } from './types.ts'

export type Fiber = {
  id: string
  label: string
  care: string | null
  shrinkage: string | null
}

export const OTHER_TYPE = 'otro'

export const FIBERS: Fiber[] = [
  {
    id: 'algodón',
    label: 'Algodón',
    care: 'Lavarropas a 30–40 °C · secar colgada · plancha alta',
    shrinkage: '3–5%',
  },
  {
    id: 'lino',
    label: 'Lino',
    care: 'Lavarropas a 30 °C · secar colgada · plancha alta con la tela húmeda',
    shrinkage: '4–8%',
  },
  {
    id: 'viscosa',
    label: 'Viscosa',
    care: 'A mano o programa delicado en frío · no retorcer · plancha media del revés',
    shrinkage: '3–10%',
  },
  {
    id: 'poliéster',
    label: 'Poliéster',
    care: 'Lavarropas a 30 °C · seca rápido · plancha baja',
    shrinkage: '0–1%',
  },
  {
    id: 'lana',
    label: 'Lana',
    care: 'A mano en frío o programa lana · secar plana · plancha con vapor y un paño encima',
    shrinkage: '3–10%',
  },
  {
    id: 'seda',
    label: 'Seda',
    care: 'A mano en frío o limpieza en seco · secar plana a la sombra · plancha baja',
    shrinkage: '1–3%',
  },
  {
    id: 'elastano',
    label: 'Elastano',
    care: 'A mano o programa delicado en frío · sin secadora · plancha baja',
    shrinkage: '1–3%',
  },
  {
    id: 'nylon',
    label: 'Nylon',
    care: 'Lavarropas en frío · secar colgada · plancha baja',
    shrinkage: '0–1%',
  },
  { id: 'otra', label: 'Otra', care: null, shrinkage: null },
]

// Compares names ignoring case and accents ("Poliester" finds "poliéster").
export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()

// By id, by name or by another of its names («Corderoy» finds pana).
const TYPES_BY_NAME = new Map(
  // The id wins over a name, and a name over another fabric's other name.
  [
    ...FABRIC_TYPES.flatMap((t) => t.aliases.map((a) => [a, t] as const)),
    ...FABRIC_TYPES.map((t) => [t.label, t] as const),
    ...FABRIC_TYPES.map((t) => [t.id, t] as const),
  ].map(([name, t]) => [normalize(name), t]),
)
export const findType = (type: string) => TYPES_BY_NAME.get(normalize(type))
// The same for two fabrics of the same type, however it was written.
export const typeKey = (type: string) => findType(type)?.id ?? normalize(type)
export const findFiber = (fiber: string) =>
  FIBERS.find((f) => normalize(f.id) === normalize(fiber))

export const WEIGHT_LABELS: Record<Weight, string> = {
  light: 'Liviana',
  medium: 'Media',
  heavy: 'Pesada',
}
