// What each notion category records. The form, the card and the −/+ buttons all
// read from here: to add a category or a field, change this file (and the
// server's CATEGORIES/FORMATS if it is a new category or format).
import { Package, type LucideIcon } from 'lucide-react'
import type { NotionCategory, NotionFormat, NotionInput } from './types.ts'

export type MeasureKey = 'quantity' | 'length' | 'meters' | 'width' | 'fullness'
export type Measure = { key: MeasureKey; label: string; unit: string }
export type Detail = {
  key: string
  label: string
  options: string[]
  strict?: boolean
}
type Variant = { measures: Measure[]; details: Detail[] }
export type Category = {
  id: NotionCategory
  label: string
  formats?: { id: NotionFormat; label: string; variant: Variant }[]
  variant?: Variant
}

const qty: Measure = { key: 'quantity', label: 'Cantidad', unit: 'u' }
const meters: Measure = { key: 'meters', label: 'Metros', unit: 'm' }
const widthMm: Measure = { key: 'width', label: 'Ancho', unit: 'mm' }
const lengthCm: Measure = { key: 'length', label: 'Largo', unit: 'cm' }
const type = (options: string[]): Detail => ({
  key: 'type',
  label: 'Tipo',
  options,
})
const teeth: Detail[] = [
  {
    key: 'teethMaterial',
    label: 'Material del diente',
    options: ['nylon', 'plástico', 'metal'],
  },
  {
    key: 'teethWidth',
    label: 'Ancho del diente',
    options: ['n.º 3', 'n.º 5', 'n.º 8'],
  },
]
const thread = (spoolLabel: string): Detail[] => [
  {
    key: 'spoolMeters',
    label: spoolLabel,
    options: ['100', '200', '500', '1000', '5000'],
  },
  type([
    'poliéster',
    'algodón',
    'para overlock',
    'elástico',
    'para jean',
    'para bordar',
  ]),
  { key: 'colorNumber', label: 'Número de color', options: [] },
]
const boningType = type(['plástica', 'de acero', 'espiral', 'busk'])

export const CATEGORIES: Category[] = [
  {
    id: 'button',
    label: 'Botón',
    variant: {
      measures: [qty, { key: 'width', label: 'Diámetro', unit: 'mm' }],
      details: [
        type(['2 agujeros', '4 agujeros', 'con pie', 'a presión', 'forrado']),
        {
          key: 'material',
          label: 'Material',
          options: ['plástico', 'madera', 'metal', 'nácar', 'coco'],
        },
      ],
    },
  },
  {
    id: 'zipper',
    label: 'Cierre',
    formats: [
      {
        id: 'finished',
        label: 'Terminado',
        variant: {
          measures: [qty, lengthCm],
          details: [
            type(['común', 'invisible', 'separable', 'de jean']),
            {
              key: 'pull',
              label: 'Tirador',
              options: ['común', 'de gota', 'decorativo'],
            },
            ...teeth,
          ],
        },
      },
      {
        id: 'continuous',
        label: 'Por metro',
        variant: { measures: [meters], details: teeth },
      },
    ],
  },
  {
    id: 'elastic',
    label: 'Elástico',
    variant: {
      measures: [meters, widthMm],
      details: [
        type(['plano', 'de cintura', 'redondo', 'de lencería', 'con puntilla']),
      ],
    },
  },
  {
    id: 'hardware',
    label: 'Herrajes',
    variant: {
      measures: [qty, { key: 'width', label: 'Medida', unit: 'mm' }],
      details: [
        type([
          'argolla',
          'hebilla',
          'ojalillo',
          'broche a presión',
          'remache',
          'regulador',
          'mosquetón',
          'corchete',
        ]),
      ],
    },
  },
  {
    id: 'thread',
    label: 'Hilo',
    formats: [
      {
        id: 'one',
        label: 'Un carretel',
        variant: {
          measures: [{ key: 'fullness', label: 'Cuánto queda', unit: '' }],
          details: thread('Metros del carretel'),
        },
      },
      {
        id: 'many',
        label: 'Varios',
        variant: {
          measures: [
            { key: 'quantity', label: 'Carreteles', unit: 'carreteles' },
          ],
          details: thread('Metros por carretel'),
        },
      },
    ],
  },
  {
    id: 'trim',
    label: 'Cinta o bies',
    variant: {
      measures: [meters, widthMm],
      details: [
        type([
          'bies',
          'cinta de raso',
          'gros',
          'puntilla',
          'galón',
          'cordón',
          'cinta de algodón',
        ]),
      ],
    },
  },
  {
    id: 'boning',
    label: 'Ballena',
    formats: [
      {
        id: 'pieces',
        label: 'Por piezas',
        variant: { measures: [qty, lengthCm, widthMm], details: [boningType] },
      },
      {
        id: 'continuous',
        label: 'Por metro',
        variant: { measures: [meters, widthMm], details: [boningType] },
      },
    ],
  },
  {
    id: 'support',
    label: 'Hombreras y soportes',
    variant: {
      measures: [qty],
      details: [
        {
          key: 'unit',
          label: 'Se cuenta en',
          options: ['unidades', 'pares'],
          strict: true,
        },
        type(['hombreras', 'cabezas de manga', 'copas', 'aros']),
        { key: 'size', label: 'Talle', options: [] },
      ],
    },
  },
  {
    id: 'label',
    label: 'Etiqueta o parche',
    variant: {
      measures: [qty, { key: 'length', label: 'Largo', unit: 'mm' }, widthMm],
      details: [
        type([
          'tejida',
          'estampada',
          'de cuero',
          'parche termoadhesivo',
          'parche bordado',
        ]),
        {
          key: 'shape',
          label: 'Forma',
          options: ['rectangular', 'cuadrada', 'redonda', 'doblada'],
        },
      ],
    },
  },
]

export const CATEGORY_ICON: LucideIcon = Package
export const findCategory = (id: NotionCategory) =>
  CATEGORIES.find((c) => c.id === id)!
export const categoryLabel = (id: NotionCategory) => findCategory(id).label

export function fieldsFor(
  category: NotionCategory,
  format: NotionFormat | null,
): Variant {
  const c = findCategory(category)
  if (c.formats)
    return (c.formats.find((f) => f.id === format) ?? c.formats[0]).variant
  return c.variant!
}

// The support «unit» is stored as the words shown; pairs are «pares».
export const PAIRS = 'pares'

const MEASURE_KEYS: MeasureKey[] = [
  'quantity',
  'length',
  'meters',
  'width',
  'fullness',
]

// Empties what the category and format do not use, so a format change leaves no
// stale measures behind.
export function cleanInput(input: NotionInput): NotionInput {
  const formats = findCategory(input.category).formats
  const format = formats
    ? formats.some((f) => f.id === input.format)
      ? input.format
      : formats[0].id
    : null
  const { measures, details } = fieldsFor(input.category, format)
  const clean = { ...input, format }
  for (const key of MEASURE_KEYS)
    if (!measures.some((m) => m.key === key)) clean[key] = null
  clean.details = Object.fromEntries(
    Object.entries(input.details).filter(
      ([k, v]) => v && details.some((d) => d.key === k),
    ),
  )
  return clean
}
