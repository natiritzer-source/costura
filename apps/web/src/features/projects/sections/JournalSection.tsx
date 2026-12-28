// The diary of a project (CO-108, CO-115): a date, a text and pictures. It is
// written without editing the project, and read by day or by month (CO-114).
import { useId, useState, type Dispatch, type SetStateAction } from 'react'
import { CalendarDays, NotebookPen, Plus } from 'lucide-react'
import { CloseAdd } from '../../../components/AddSection.tsx'
import {
  buttonPrimary,
  buttonSecondary,
  input,
} from '../../../components/classes.ts'
import type { Photo } from '../../../components/common.ts'
import PhotoPicker from '../../../components/photos/PhotoPicker.tsx'
import { usePreference } from '../../../components/preferences.ts'
import Segmented from '../../../components/Segmented.tsx'
import { ErrorMessage } from '../../../components/ui.tsx'
import { fileUrl } from '../../../lib/api.ts'
import { useEditing } from '../editing.ts'
import {
  byMonth,
  emptyEntry,
  hasEntry,
  monthTitle,
  newestFirst,
  shortDay,
  today,
  weekday,
  type EntryDraft,
} from '../journal.ts'
import { Remove, SavedInput } from '../RowInputs.tsx'
import { MAX_JOURNAL, type JournalEntry } from '../types.ts'
import JournalCalendar from './JournalCalendar.tsx'
import { Section, type SectionProps } from './shared.tsx'

type SetDraft = Dispatch<SetStateAction<EntryDraft>>
type Uploading = {
  // Whether a picture of the journal is on its way.
  uploading: boolean
  onUploading: (busy: boolean) => void
}

function EntryForm({
  draft,
  onDraft,
  busy,
  uploading,
  onUploading,
  onAdd,
}: Uploading & {
  draft: EntryDraft
  onDraft: SetDraft
  busy: boolean
  onAdd: () => void
}) {
  const id = useId()
  const ready = hasEntry(draft) && !busy && !uploading
  // Over what there is by then: writing goes on while a picture uploads.
  const set = (change: Partial<EntryDraft>) =>
    onDraft((cur) => ({ ...cur, ...change }))
  return (
    <form
      className="space-y-3 rounded-2xl border border-line bg-field p-4 focus-within:border-brand"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onAdd()
      }}
    >
      <label htmlFor={`${id}-text`} className="sr-only">
        Texto del diario
      </label>
      {/* The box around is the field: it shows the focus. */}
      <textarea
        id={`${id}-text`}
        className="block field-sizing-content min-h-24 w-full resize-none bg-transparent leading-relaxed outline-none placeholder:text-muted"
        value={draft.text}
        maxLength={5000}
        placeholder="Qué hiciste, qué aprendiste, cómo va quedando…"
        onChange={(e) => set({ text: e.target.value })}
      />
      <PhotoPicker
        simple
        photos={draft.photos}
        onChange={(photos) => set({ photos })}
        onBusy={onUploading}
        actions={
          <>
            <label htmlFor={`${id}-date`} className="sr-only">
              Fecha
            </label>
            <input
              id={`${id}-date`}
              type="date"
              className={`${input} max-w-40`}
              value={draft.date}
              onChange={(e) => set({ date: e.target.value })}
            />
            <button
              type="submit"
              className={`${buttonPrimary} ml-auto`}
              disabled={!ready}
            >
              Agregar al diario
            </button>
          </>
        }
      />
    </form>
  )
}

// The first picture large and the others in a row below. Each opens whole.
function Pictures({ photos }: { photos: Photo[] }) {
  return (
    <ul aria-label="Fotos" className="grid grid-cols-3 gap-1.5">
      {photos.map((p, i) => (
        <li key={p.full} className={i === 0 ? 'col-span-3' : ''}>
          <a
            href={fileUrl(p.full)}
            target="_blank"
            rel="noopener"
            className="block overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-brand"
          >
            <img
              src={fileUrl(i === 0 ? p.full : p.thumb)}
              alt={`Abrir la foto ${i + 1}`}
              loading="lazy"
              className={`w-full object-cover ${i === 0 ? 'aspect-[4/3]' : 'aspect-square'}`}
            />
          </a>
        </li>
      ))}
    </ul>
  )
}

function Entry({
  entry,
  busy,
  onUploading,
  onChange,
  onRemove,
}: {
  entry: JournalEntry
  busy: boolean
  onUploading: (busy: boolean) => void
  onChange: (change: Partial<JournalEntry>) => void
  onRemove: () => void
}) {
  const id = useId()
  const editing = useEditing()
  if (!editing)
    return (
      <div
        className={
          entry.photos.length > 0
            ? 'grid gap-4 sm:grid-cols-2 sm:gap-6'
            : undefined
        }
      >
        <div className="min-w-0 space-y-2">
          <h4 className="font-semibold text-brand first-letter:uppercase">
            <time dateTime={entry.date}>
              {weekday(entry.date)} {shortDay(entry.date)}
              <span className="sr-only"> de {entry.date.slice(0, 4)}</span>
            </time>
          </h4>
          {entry.text && (
            <p className="leading-relaxed wrap-break-word whitespace-pre-line">
              {entry.text}
            </p>
          )}
        </div>
        {entry.photos.length > 0 && <Pictures photos={entry.photos} />}
      </div>
    )
  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <div>
          <label htmlFor={`${id}-date`} className="sr-only">
            Fecha de la entrada
          </label>
          <input
            id={`${id}-date`}
            type="date"
            className={input}
            defaultValue={entry.date}
            // On leaving it: while it is typed the order would jump.
            onBlur={(e) => {
              if (!e.target.value) e.target.value = entry.date
              else if (e.target.value !== entry.date)
                onChange({ date: e.target.value })
            }}
          />
        </div>
        <Remove
          label={`Quitar del diario: ${entry.text.slice(0, 40) || 'foto'}`}
          busy={busy}
          onClick={onRemove}
        />
      </div>
      <SavedInput
        label="Entrada del diario"
        className="[&>label]:sr-only"
        multiline
        maxLength={5000}
        value={entry.text}
        onSave={(v) => {
          if (!v.trim() && entry.photos.length === 0) return false
          onChange({ text: v.trim() })
        }}
      />
      <PhotoPicker
        simple
        photos={entry.photos}
        onChange={(photos) => onChange({ photos })}
        onBusy={onUploading}
      />
    </>
  )
}

type View = 'entries' | 'calendar'

export default function JournalSection({
  project,
  busy,
  save,
  draft,
  onDraft,
  uploading,
  onUploading,
  onAdd,
}: Omit<SectionProps, 'projects'> &
  Uploading & {
    draft: EntryDraft
    onDraft: SetDraft
    // Adds what is written; says what went wrong, or null.
    onAdd: () => Promise<string | null>
  }) {
  const { journal } = project
  const [error, setError] = useState<string | null>(null)
  const [writing, setWriting] = useState(false)
  const [view, setView] = usePreference<View>('costura.journalView', 'entries')
  // The calendar opens where something was last written.
  const [selected, setSelected] = useState(
    () => newestFirst(journal)[0]?.date ?? today(),
  )
  const [month, setMonth] = useState(selected.slice(0, 7))
  const calendar = view === 'calendar'

  function goTo(date: string) {
    setSelected(date)
    setMonth(date.slice(0, 7))
  }
  function choose(date: string) {
    goTo(date)
    // Writing starts on the chosen day; what is already written keeps its own.
    if (writing && !hasEntry(draft)) onDraft({ ...draft, date })
  }
  function close() {
    setWriting(false)
    setError(null)
  }

  const list = (entries: JournalEntry[]) => (
    <ul className="space-y-4" aria-label="Entradas">
      {entries.map((e) => (
        <li
          key={e.id}
          className="space-y-3 rounded-2xl bg-brand-soft/45 p-4 sm:p-5"
        >
          <Entry
            entry={e}
            busy={busy}
            onUploading={onUploading}
            onChange={(change) => {
              save((cur) => ({
                journal: cur.journal.map((x) =>
                  x.id === e.id ? { ...x, ...change } : x,
                ),
              }))
              // Moved to another day: the calendar goes with it.
              if (change.date) goTo(change.date)
            }}
            onRemove={() =>
              save((cur) => ({
                journal: cur.journal.filter((x) => x.id !== e.id),
              }))
            }
          />
        </li>
      ))}
    </ul>
  )
  const ofDay = newestFirst(journal.filter((e) => e.date === selected))

  return (
    <Section title="Diario">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Diario</h2>
        <div className="flex items-center gap-2">
          <Segmented<View>
            label="Cómo ver el diario"
            value={view}
            onChange={setView}
            options={[
              { value: 'entries', label: 'Ver entradas', icon: NotebookPen },
              {
                value: 'calendar',
                label: 'Ver calendario',
                icon: CalendarDays,
              },
            ]}
          />
          {writing ? (
            <CloseAdd
              disabled={uploading}
              onClick={() => {
                onDraft(emptyEntry())
                close()
              }}
            />
          ) : (
            journal.length < MAX_JOURNAL && (
              <button
                type="button"
                className={`${buttonSecondary} whitespace-nowrap`}
                disabled={busy}
                onClick={() => {
                  if (calendar) onDraft({ ...draft, date: selected })
                  setWriting(true)
                }}
              >
                <Plus className="size-4" aria-hidden />
                Escribir
              </button>
            )
          )}
        </div>
      </div>
      {writing && (
        <EntryForm
          draft={draft}
          onDraft={onDraft}
          busy={busy}
          uploading={uploading}
          onUploading={onUploading}
          onAdd={async () => {
            const date = draft.date || today()
            const wrong = await onAdd()
            // What was written stays if it could not be saved.
            if (wrong) return setError(wrong)
            close()
            goTo(date)
          }}
        />
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}

      {calendar ? (
        <>
          <JournalCalendar
            journal={journal}
            month={month}
            onMonth={setMonth}
            selected={selected}
            onSelect={choose}
          />
          {ofDay.length > 0 ? (
            list(ofDay)
          ) : (
            <p className="rounded-2xl bg-brand-soft/45 p-5 text-center text-muted">
              No escribiste nada este día.
            </p>
          )}
        </>
      ) : journal.length === 0 ? (
        <p className="text-sm text-muted">
          Lo que vas haciendo, con fotos: así te acuerdas de todo si lo vuelves
          a hacer.
        </p>
      ) : (
        <div className="space-y-8">
          {byMonth(journal).map((m) => (
            <section key={m.month} className="space-y-4">
              <h3 className="font-title text-xl font-semibold">
                {monthTitle(m.month)}
              </h3>
              {list(m.days.flatMap((d) => d.entries))}
            </section>
          ))}
        </div>
      )}
    </Section>
  )
}
