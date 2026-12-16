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

// Usual filament colours and a sample of each, to fill the swatch from the
// name. The first word that matches wins: «azul cielo» is «azul».
const COLORS: [string, string][] = [
  ['blanco', '#f5f5f5'],
  ['negro', '#1a1a1a'],
  ['gris', '#8a8a8a'],
  ['plata', '#c0c0c0'],
  ['plateado', '#c0c0c0'],
  ['rojo', '#d32f2f'],
  ['naranja', '#f57c00'],
  ['amarillo', '#fbc02d'],
  ['dorado', '#c9a227'],
  ['oro', '#c9a227'],
  ['verde', '#388e3c'],
  ['celeste', '#4fc3f7'],
  ['azul', '#1e63c6'],
  ['turquesa', '#26a69a'],
  ['violeta', '#7b1fa2'],
  ['morado', '#7b1fa2'],
  ['lila', '#b39ddb'],
  ['rosa', '#f06292'],
  ['fucsia', '#d81b60'],
  ['marron', '#6d4c41'],
  ['beige', '#d7c4a3'],
  ['crema', '#f3e5c0'],
  ['madera', '#a47551'],
  ['transparente', '#e8f1f5'],
  ['natural', '#efe9dc'],
]

export function colorFor(name: string): string | null {
  const words = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/)
  for (const w of words) {
    const found = COLORS.find(([c]) => w === c || w === `${c}s`)
    if (found) return found[1]
  }
  return null
}
