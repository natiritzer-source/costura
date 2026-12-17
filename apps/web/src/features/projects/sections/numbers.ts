// Numbers and lists in the rows of a project's sections.
export const num = (n: number) =>
  n.toLocaleString('es', { maximumFractionDigits: 2 })
export const numberText = (n: number | null) =>
  n === null ? '' : String(n).replace('.', ',')
export const parseNumber = (s: string) =>
  s.trim() === '' ? null : Number(s.trim().replace(',', '.'))
export const replace = <T>(list: T[], i: number, row: T) =>
  list.map((r, j) => (j === i ? row : r))
// A number field: refuses what is not a number by putting the old value back.
export const amount = (text: string, apply: (n: number | null) => void) => {
  const n = parseNumber(text)
  if (n !== null && (Number.isNaN(n) || n < 0)) return false
  apply(n)
}
