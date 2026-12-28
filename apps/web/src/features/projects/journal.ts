// The journal of a project (CO-108). Pure functions, tested.
import type { JournalEntry, ProjectInput } from './types.ts'
import { MAX_JOURNAL } from './types.ts'

// What is being written and not added yet.
export type EntryDraft = Omit<JournalEntry, 'id'>
export const today = () => new Date().toLocaleDateString('sv') // AAAA-MM-DD
export const emptyEntry = (): EntryDraft => ({
  date: today(),
  text: '',
  photos: [],
})
export const hasEntry = (draft: EntryDraft) =>
  draft.text.trim() !== '' || draft.photos.length > 0
export const newEntry = (draft: EntryDraft): JournalEntry => ({
  ...draft,
  date: draft.date || today(),
  text: draft.text.trim(),
  id: crypto.randomUUID(),
})

// What was written and not added counts when saving the project.
export const withEntry = (p: ProjectInput, draft: EntryDraft): ProjectInput =>
  hasEntry(draft) && p.journal.length < MAX_JOURNAL
    ? { ...p, journal: [...p.journal, newEntry(draft)] }
    : p

// The last day first and, within a day, the last one written.
export const newestFirst = (journal: JournalEntry[]) =>
  journal
    .map((entry, i) => ({ entry, i }))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.i - a.i)
    .map(({ entry }) => entry)

// The pages of the diary: each month with its days, and each day with what was
// written, the newest first.
export type DiaryDay = { date: string; entries: JournalEntry[] }
export type DiaryMonth = { month: string; days: DiaryDay[] }
export function byMonth(journal: JournalEntry[]): DiaryMonth[] {
  const months: DiaryMonth[] = []
  for (const entry of newestFirst(journal)) {
    const month = entry.date.slice(0, 7)
    if (months.at(-1)?.month !== month) months.push({ month, days: [] })
    const { days } = months.at(-1)!
    if (days.at(-1)?.date !== entry.date)
      days.push({ date: entry.date, entries: [] })
    days.at(-1)!.entries.push(entry)
  }
  return months
}

// Months are AAAA-MM. Counted in UTC, so no clock change moves a day.
export function addMonths(month: string, n: number) {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}

// The days of a month in weeks that start on Monday; null outside of it.
export function weeksOf(month: string): (string | null)[][] {
  const [y, m] = month.split('-').map(Number)
  const before = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const cells = Array.from(
    { length: Math.ceil((before + count) / 7) * 7 },
    (_, i) => {
      const day = i - before + 1
      return day < 1 || day > count
        ? null
        : `${month}-${String(day).padStart(2, '0')}`
    },
  )
  return Array.from({ length: cells.length / 7 }, (_, i) =>
    cells.slice(i * 7, i * 7 + 7),
  )
}

// How dates read. At noon, so the time zone never moves the day.
const dateText = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00`).toLocaleDateString('es', options)
export const longDay = (date: string) =>
  dateText(date, { day: 'numeric', month: 'long', year: 'numeric' })
export const weekday = (date: string) => dateText(date, { weekday: 'long' })
// Without the year, which the month above already says.
export const shortDay = (date: string) =>
  dateText(date, { day: 'numeric', month: 'long' })
export const monthTitle = (month: string) => {
  const text = dateText(`${month}-01`, { month: 'long', year: 'numeric' })
  return text[0].toUpperCase() + text.slice(1)
}
