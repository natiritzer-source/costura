// Someone you sew for (you included), with their measurements.
// The web app keeps a copy in apps/web/src/features/people/types.ts.

// Every measurement the app knows, in cm. Names and how to take each one live
// in apps/web/src/features/people/measures.ts.
export const MEASURE_KEYS = [
  'height',
  'neck',
  'highBust',
  'bust',
  'underBust',
  'waist',
  'highHip',
  'hip',
  'shoulderWidth',
  'shoulderLength',
  'backWidth',
  'chestWidth',
  'frontLength',
  'backLength',
  'bustSpan',
  'bustHeight',
  'armLength',
  'bicep',
  'wrist',
  'rise',
  'outseam',
  'inseam',
  'thigh',
  'knee',
  'ankle',
] as const
export type MeasureKey = (typeof MEASURE_KEYS)[number]

// One measuring session: what was measured that day.
export type Take = {
  id: string
  date: string // AAAA-MM-DD
  values: Partial<Record<MeasureKey, number>>
  custom: { name: string; value: number }[]
}

// Which size table fits this person, to recommend a size from measurements.
export const SIZE_TABLES = ['women', 'men'] as const
export type SizeTable = (typeof SIZE_TABLES)[number]

export type Person = {
  id: string
  name: string
  isMe: boolean
  notes: string
  size: string // by eye: «M», «42», «8 años», or ''
  sizeTable: SizeTable | null
  takes: Take[] // in the order they were taken
  createdAt: string
  updatedAt: string
}
export type PersonInput = Omit<Person, 'id' | 'createdAt' | 'updatedAt'>
export const PERSON_DEFAULTS = {
  isMe: false,
  notes: '',
  size: '',
  sizeTable: null,
  takes: [],
} satisfies Partial<Person>
