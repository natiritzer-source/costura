// The journal by month (CO-114): what was written each day. Choosing a day is
// up to the section, which shows its entries below.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { buttonSecondary, iconButton } from '../../../components/classes.ts'
import { addMonths, longDay, monthTitle, today, weeksOf } from '../journal.ts'
import { fileUrl } from '../../../lib/api.ts'
import type { JournalEntry } from '../types.ts'

const WEEKDAYS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']

export default function JournalCalendar({
  journal,
  month,
  onMonth,
  selected,
  onSelect,
}: {
  journal: JournalEntry[]
  month: string // AAAA-MM
  onMonth: (month: string) => void
  selected: string // AAAA-MM-DD
  onSelect: (date: string) => void
}) {
  const now = today()
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-title text-xl font-semibold" aria-live="polite">
          {monthTitle(month)}
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => onSelect(now)}
          >
            Hoy
          </button>
          <button
            type="button"
            className={iconButton}
            aria-label="Mes anterior"
            title="Mes anterior"
            onClick={() => onMonth(addMonths(month, -1))}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={iconButton}
            aria-label="Mes siguiente"
            title="Mes siguiente"
            onClick={() => onMonth(addMonths(month, 1))}
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      <div
        role="group"
        aria-label={`Días de ${monthTitle(month)}`}
        className="grid grid-cols-7 gap-1 sm:gap-1.5"
      >
        {WEEKDAYS.map((d) => (
          <span
            key={d}
            className="pb-1 text-center text-sm text-muted"
            aria-hidden
          >
            {d}
          </span>
        ))}
        {weeksOf(month)
          .flat()
          .map((date, i) => {
            if (!date) return <span key={i} />
            const entries = journal.filter((e) => e.date === date)
            const count = entries.length
            const picture = entries.flatMap((e) => e.photos)[0]
            return (
              <button
                key={date}
                type="button"
                aria-label={`${longDay(date)}${count ? `, ${count} ${count === 1 ? 'entrada' : 'entradas'}` : ''}`}
                aria-pressed={selected === date}
                aria-current={date === now ? 'date' : undefined}
                onClick={() => onSelect(date)}
                className={`relative flex min-h-12 min-w-0 cursor-pointer flex-col items-center gap-1 overflow-hidden rounded-xl p-1 outline-offset-2 hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand sm:min-h-24 sm:items-start sm:p-1.5 ${count ? 'bg-brand-soft' : 'bg-brand-soft/35'} ${selected === date ? 'ring-2 ring-brand' : ''}`}
              >
                {picture && (
                  <img
                    src={fileUrl(picture.thumb)}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover"
                  />
                )}
                <span
                  className={`relative flex size-6 items-center justify-center rounded-full text-sm ${date === now ? 'bg-brand font-semibold text-brand-ink' : picture ? 'bg-card/90 font-medium' : ''}`}
                >
                  {Number(date.slice(8))}
                </span>
                {/* Without a picture: a dot on the phone, its words elsewhere. */}
                {count > 0 && !picture && (
                  <>
                    <span className="size-1.5 rounded-full bg-brand sm:hidden" />
                    <span className="hidden w-full text-left text-xs wrap-break-word sm:line-clamp-3">
                      {entries[0].text}
                    </span>
                  </>
                )}
              </button>
            )
          })}
      </div>
    </div>
  )
}
