// What each filament material is like, and its usual temperatures. General
// guidance: the spool's label wins.
import type { Material } from './types.ts'

export type MaterialInfo = {
  id: Material
  label: string
  nozzle: string // °C
  bed: string // °C
  note: string
}

export const MATERIAL_INFO: MaterialInfo[] = [
  {
    id: 'pla',
    label: 'PLA',
    nozzle: '190–220',
    bed: '50–60',
    note: 'El más fácil: piezas decorativas y prototipos. Se ablanda al sol.',
  },
  {
    id: 'plaPlus',
    label: 'PLA+',
    nozzle: '200–230',
    bed: '50–60',
    note: 'PLA más resistente a golpes.',
  },
  {
    id: 'silk',
    label: 'PLA seda',
    nozzle: '200–230',
    bed: '50–60',
    note: 'Brillo metalizado; más frágil que el PLA común.',
  },
  {
    id: 'petg',
    label: 'PETG',
    nozzle: '220–250',
    bed: '70–85',
    note: 'Resiste agua, calor moderado y golpes. Hace hilos: baja la temperatura o sube la retracción.',
  },
  {
    id: 'tpu',
    label: 'TPU (flexible)',
    nozzle: '210–230',
    bed: '40–60',
    note: 'Flexible: fundas, juntas, suelas. Imprímelo lento.',
  },
  {
    id: 'abs',
    label: 'ABS',
    nozzle: '230–260',
    bed: '95–110',
    note: 'Resiste calor; necesita cerramiento y ventilación.',
  },
  {
    id: 'asa',
    label: 'ASA',
    nozzle: '240–260',
    bed: '90–110',
    note: 'Como el ABS, pero aguanta el sol: piezas de exterior.',
  },
  {
    id: 'nylon',
    label: 'Nylon',
    nozzle: '240–270',
    bed: '70–90',
    note: 'Muy resistente; absorbe humedad: sécalo antes de usar.',
  },
  {
    id: 'pc',
    label: 'Policarbonato',
    nozzle: '260–300',
    bed: '100–120',
    note: 'Muy duro y resistente al calor; impresora con cerramiento.',
  },
  {
    id: 'wood',
    label: 'PLA madera',
    nozzle: '190–220',
    bed: '50–60',
    note: 'Con fibra de madera: usa boquilla de 0,5 mm o más.',
  },
  {
    id: 'carbon',
    label: 'Con fibra de carbono',
    nozzle: '220–260',
    bed: '60–90',
    note: 'Rígido y liviano; gasta la boquilla de latón: usa una de acero endurecido.',
  },
  { id: 'other', label: 'Otro', nozzle: '', bed: '', note: '' },
]

export const findMaterial = (id: Material | null) =>
  MATERIAL_INFO.find((m) => m.id === id) ?? null

export const materialLabel = (id: Material | null) =>
  findMaterial(id)?.label ?? ''
