// A filament spool (bobina) for 3D printing (CO-73). Copy of
// apps/server/src/filaments/model.ts: change both together.
import { COMMON_DEFAULTS, type Common } from '../../components/common.ts'

export const MATERIALS = [
  'pla',
  'plaPlus',
  'silk',
  'petg',
  'tpu',
  'abs',
  'asa',
  'nylon',
  'pc',
  'wood',
  'carbon',
  'other',
] as const
export type Material = (typeof MATERIALS)[number]

export const DIAMETERS = [1.75, 2.85] as const

// Grams added to the spool or used from it, with its date.
export type GramEntry = {
  id: string
  date: string // AAAA-MM-DD
  kind: 'added' | 'used'
  grams: number
  note: string
}

// `price` is per spool. What is left is `grams` plus and minus `log`.
export type Filament = Common & {
  id: string
  brand: string
  material: Material | null
  colorHex: string // «#1e90ff» for the swatch, or ''
  diameter: number | null // mm
  netGrams: number | null // filament on a new spool, from the label
  spoolGrams: number | null // the empty spool, to weigh what is left
  grams: number | null // what it had when it was loaded
  log: GramEntry[]
  nozzleTemp: string // «200–220»
  bedTemp: string
  openedAt: string // AAAA-MM-DD or ''
  driedAt: string
  createdAt: string
  updatedAt: string
}

export type FilamentInput = Omit<Filament, 'id' | 'createdAt' | 'updatedAt'>

// An empty filament, to start a form.
export const FILAMENT_DEFAULTS: FilamentInput = {
  ...COMMON_DEFAULTS,
  color: '',
  store: '',
  storeUrl: '',
  notes: '',
  brand: '',
  material: null,
  colorHex: '',
  diameter: 1.75,
  netGrams: 1000,
  spoolGrams: null,
  grams: null,
  log: [],
  nozzleTemp: '',
  bedTemp: '',
  openedAt: '',
  driedAt: '',
}
