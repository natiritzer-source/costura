// What the app knows about common fabric types (the weave) and fibers. The
// suggestions are general rules of thumb for beginners, always shown as suggestions.
import type { Ease, Weight } from './types.ts'

export type FabricType = {
  id: string
  label: string
  ease: Ease
  reason: string
  ideas: string[]
}

export type Fiber = {
  id: string
  label: string
  care: string | null
  shrinkage: string | null
}

export const OTHER_TYPE = 'otro'

export const FABRIC_TYPES: FabricType[] = [
  {
    id: 'popelina',
    label: 'Popelina',
    ease: 'easy',
    reason: 'Tejido plano y firme: no resbala ni se estira.',
    ideas: [
      'Camisa',
      'Vestido camisero',
      'Blusa',
      'Ropa de niños',
      'Bolsa de tela',
    ],
  },
  {
    id: 'lino',
    label: 'Lino',
    ease: 'medium',
    reason:
      'Se deshilacha y los bordes cortados se deforman: conviene sobrehilar enseguida.',
    ideas: [
      'Camisa',
      'Pantalón ancho',
      'Vestido de verano',
      'Servilletas o mantel',
      'Delantal',
    ],
  },
  {
    id: 'gabardina',
    label: 'Gabardina',
    ease: 'easy',
    reason:
      'Firme y estable. En costuras con varias capas usa una aguja más gruesa.',
    ideas: ['Pantalón', 'Falda', 'Chaqueta liviana', 'Short'],
  },
  {
    id: 'denim',
    label: 'Denim (jean)',
    ease: 'medium',
    reason:
      'Grueso: necesita aguja para jean y paciencia en las costuras con muchas capas.',
    ideas: ['Jean', 'Falda', 'Chaqueta', 'Bolso tote'],
  },
  {
    id: 'jersey',
    label: 'Jersey (punto)',
    ease: 'medium',
    reason:
      'Es tejido de punto: se estira. Pide aguja de punta bola y puntada elástica u overlock.',
    ideas: ['Remera', 'Vestido de punto', 'Pijama', 'Leggings'],
  },
  {
    id: 'viscosa',
    label: 'Viscosa / rayón',
    ease: 'medium',
    reason:
      'Fluida y algo resbaladiza: se mueve al cortar. Corta sobre papel o con pesas.',
    ideas: ['Blusa', 'Vestido fluido', 'Falda midi', 'Pantalón palazzo'],
  },
  {
    id: 'gasa',
    label: 'Gasa / chifón',
    ease: 'hard',
    reason:
      'Muy liviana y resbaladiza: cuesta cortar recto y las costuras se fruncen.',
    ideas: ['Blusa', 'Pañuelo', 'Capa sobre un vestido', 'Mangas'],
  },
  {
    id: 'saten',
    label: 'Satén',
    ease: 'hard',
    reason: 'Resbala, marca los alfileres y muestra cada error de planchado.',
    ideas: ['Vestido de fiesta', 'Falda al bies', 'Pijama', 'Coleteros'],
  },
  {
    id: 'polar',
    label: 'Polar',
    ease: 'easy',
    reason: 'No se deshilacha y perdona errores; solo es grueso.',
    ideas: ['Buzo', 'Manta', 'Gorro y cuello', 'Abrigo para niños'],
  },
  {
    id: 'lana',
    label: 'Lana (paño)',
    ease: 'medium',
    reason:
      'Se trabaja bien, pero pide planchado con vapor y cuidado al lavar.',
    ideas: ['Falda', 'Abrigo', 'Chaleco', 'Pantalón de invierno'],
  },
  {
    id: 'tul',
    label: 'Tul',
    ease: 'hard',
    reason: 'Transparente y se engancha: difícil de marcar y de coser recto.',
    ideas: ['Falda de tul', 'Enagua', 'Velo', 'Decoración'],
  },
  {
    id: 'entretela',
    label: 'Entretela',
    ease: 'easy',
    reason:
      'Va por el revés para dar cuerpo; la termoadhesiva se pega con la plancha.',
    ideas: ['Cuello', 'Puños', 'Cinturilla', 'Tapeta', 'Vista'],
  },
  {
    id: 'forro',
    label: 'Forro',
    ease: 'medium',
    reason:
      'Liviano y a veces resbaladizo: corta con cuidado, queda por dentro.',
    ideas: ['Forro de saco', 'Forro de falda', 'Bolsillos', 'Forro de cartera'],
  },
]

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

export const findType = (type: string) =>
  FABRIC_TYPES.find((t) => normalize(t.id) === normalize(type))
export const findFiber = (fiber: string) =>
  FIBERS.find((f) => normalize(f.id) === normalize(fiber))

export const WEIGHT_LABELS: Record<Weight, string> = {
  light: 'Liviana',
  medium: 'Media',
  heavy: 'Pesada',
}
