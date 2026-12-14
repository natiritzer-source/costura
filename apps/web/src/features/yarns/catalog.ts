// Yarn thickness and fibers, with what is usual for each.
import { normalize } from '../fabrics/catalog.ts'
import type { Wash, Yarn } from './types.ts'

export type Thickness = {
  value: number
  label: string
  needles: string // mm
  hook: string // mm
  ideas: string
}

// Craft Yarn Council: craftyarncouncil.com/standards/yarn-weight-system.
// `ideas` are ours.
export const THICKNESSES: Thickness[] = [
  {
    value: 0,
    label: 'Encaje (lace)',
    needles: '1,5–2,25',
    hook: '2,25',
    ideas: 'Chales y encaje',
  },
  {
    value: 1,
    label: 'Superfina (fingering, medias)',
    needles: '2,25–3,25',
    hook: '2,25–3,5',
    ideas: 'Medias, chales y ropa de bebé',
  },
  {
    value: 2,
    label: 'Fina (sport)',
    needles: '3,25–3,75',
    hook: '3,5–4,5',
    ideas: 'Ropa de bebé y suéteres livianos',
  },
  {
    value: 3,
    label: 'Ligera (DK)',
    needles: '3,75–4,5',
    hook: '4,5–5,5',
    ideas: 'Suéteres, gorros y mantas livianas',
  },
  {
    value: 4,
    label: 'Media (worsted, aran)',
    needles: '4,5–5,5',
    hook: '5,5–6,5',
    ideas: 'Suéteres, gorros, bufandas y mantas',
  },
  {
    value: 5,
    label: 'Gruesa (chunky)',
    needles: '5,5–8',
    hook: '6,5–9',
    ideas: 'Bufandas, gorros y chaquetas abrigadas',
  },
  {
    value: 6,
    label: 'Supergruesa (super bulky)',
    needles: '8–12,75',
    hook: '9–15',
    ideas: 'Cuellos, gorros y mantas rápidas',
  },
  {
    value: 7,
    label: 'Gigante (jumbo)',
    needles: '12,75 o más',
    hook: '15 o más',
    ideas: 'Mantas y almohadones de punto gigante',
  },
]

export const findThickness = (value: number | null) =>
  THICKNESSES.find((t) => t.value === value)

const WOOL = 'A mano en frío, sin frotar ni retorcer · secar plana'
const DELICATE = 'A mano en frío, con mucho cuidado · secar plana a la sombra'
const PLANT = 'Lavarropas a 30 °C, programa suave · secar plana'
const SYNTHETIC = 'Lavarropas a 30 °C · secar plana · sin plancha'

export const FIBERS: { id: string; label: string; care: string }[] = [
  { id: 'merino', label: 'Merino', care: WOOL },
  { id: 'lana', label: 'Lana', care: WOOL },
  { id: 'alpaca', label: 'Alpaca', care: WOOL },
  { id: 'mohair', label: 'Mohair', care: DELICATE },
  { id: 'cashmere', label: 'Cashmere', care: DELICATE },
  { id: 'seda', label: 'Seda', care: DELICATE },
  { id: 'algodón', label: 'Algodón', care: PLANT },
  { id: 'lino', label: 'Lino', care: PLANT },
  { id: 'bambú', label: 'Bambú', care: PLANT },
  { id: 'viscosa', label: 'Viscosa', care: WOOL },
  { id: 'acrílico', label: 'Acrílico', care: SYNTHETIC },
  { id: 'nylon', label: 'Nylon (poliamida)', care: SYNTHETIC },
  { id: 'poliéster', label: 'Poliéster', care: SYNTHETIC },
  {
    id: 'elastano',
    label: 'Elastano',
    care: 'Lavarropas en frío, programa suave · sin secadora',
  },
]

export const findFiber = (fiber: string) =>
  FIBERS.find((f) => normalize(f.id) === normalize(fiber))
export const fiberLabel = (fiber: string) => findFiber(fiber)?.label ?? fiber

// What the main fiber usually asks for; the label always wins.
export function suggestedCare(composition: Yarn['composition']): string | null {
  const main = [...composition].sort((a, b) => b.percent - a.percent)[0]
  return main ? (findFiber(main.fiber)?.care ?? null) : null
}

export const WASH_LABELS: Record<Wash, string> = {
  machine: 'Apta para lavarropas',
  hand: 'Solo a mano',
}
