// Add or edit a project's own data. The workspace (patterns, fabrics,
// notions) is edited on the project's page and kept as it is here; a new
// project can start with its patterns.
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { TagInput } from '../../components/CommonFields.tsx'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../../components/classes.ts'
import type { Photo } from '../../components/common.ts'
import PhotoPicker from '../../components/photos/PhotoPicker.tsx'
import { ErrorMessage } from '../../components/ui.tsx'
import { useMeta } from '../../lib/meta.ts'
import { usePeople } from '../people/api.ts'
import PeoplePicker from '../people/PeoplePicker.tsx'
import PatternList from './PatternList.tsx'
import { newPattern } from './patterns.ts'
import { statusLabel } from './statuses.ts'
import { CRAFT_ICONS, CRAFT_LABELS } from './crafts.ts'
import {
  CRAFTS,
  DEFAULT_PRINTER,
  STATUSES,
  type Craft,
  type Project,
  type ProjectInput,
  type ProjectStatus,
} from './types.ts'

type Props = {
  initial?: Project
  submitLabel: string
  cancelTo: string
  onSubmit: (input: ProjectInput) => Promise<void>
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  )
}

export default function ProjectForm({
  initial,
  submitLabel,
  cancelTo,
  onSubmit,
}: Props) {
  const id = useId()
  const meta = useMeta()
  const { people, add } = usePeople()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [craft, setCraft] = useState<Craft>(initial?.craft ?? 'sewing')
  const [status, setStatus] = useState<ProjectStatus>(initial?.status ?? 'idea')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [photos, setPhotos] = useState<Photo[]>(initial?.photos ?? [])
  const [uploading, setUploading] = useState(false)
  const [patterns, setPatterns] = useState(initial?.patterns ?? [])
  const [patternDraft, setPatternDraft] = useState('')
  const [uploadingDocs, setUploadingDocs] = useState(false)
  const [startedAt, setStartedAt] = useState(initial?.startedAt ?? '')
  const [deadline, setDeadline] = useState(initial?.deadline ?? '')
  const [finishedAt, setFinishedAt] = useState(initial?.finishedAt ?? '')
  const [tags, setTags] = useState(initial?.tags ?? [])
  const [madeFor, setMadeFor] = useState(initial?.madeFor ?? [])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!title.trim()) return setError('Ponle un título al proyecto.')
    if (uploading) return setError('Espera a que terminen de subir las fotos.')
    if (uploadingDocs)
      return setError('Espera a que termine de subir el documento del patrón.')
    setSaving(true)
    try {
      await onSubmit({
        title: title.trim(),
        status,
        description,
        photos,
        startedAt,
        deadline,
        finishedAt,
        tags,
        madeFor,
        // A name or link typed but not added yet counts too.
        patterns:
          craft !== 'print3d' && patternDraft.trim() && patterns.length < 5
            ? [...patterns, newPattern(patternDraft)]
            : patterns,
        fabrics: initial?.fabrics ?? [],
        notions: initial?.notions ?? [],
        others: initial?.others ?? [],
        tasks: initial?.tasks ?? [],
        purchases: initial?.purchases ?? [],
        collectionId: initial?.collectionId ?? null,
        craft,
        models: initial?.models ?? [],
        pieces: initial?.pieces ?? [],
        filaments: initial?.filaments ?? [],
        // A new 3D project prints on the usual printer.
        printer:
          initial?.printer || (craft === 'print3d' ? DEFAULT_PRINTER : ''),
        printSettings: initial?.printSettings ?? '',
        printHours: initial?.printHours ?? null,
      })
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <section className={`${card} space-y-5 p-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field label="Título" htmlFor={`${id}-title`}>
              <input
                id={`${id}-title`}
                className={input}
                value={title}
                maxLength={120}
                required
                placeholder="Por ejemplo «Camisa de lino»"
                onChange={(e) => setTitle(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Estado" htmlFor={`${id}-status`}>
            <select
              id={`${id}-status`}
              className={input}
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s, craft)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <fieldset>
          <legend className="font-medium">Tipo de proyecto</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {CRAFTS.map((c) => {
              const Icon = CRAFT_ICONS[c]
              return (
                <label
                  key={c}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 ${craft === c ? 'border-brand bg-brand-soft' : 'border-line'}`}
                >
                  <input
                    type="radio"
                    name={`${id}-craft`}
                    value={c}
                    checked={craft === c}
                    onChange={() => setCraft(c)}
                    className="accent-brand"
                  />
                  <Icon className="size-4" aria-hidden />
                  {CRAFT_LABELS[c]}
                </label>
              )
            })}
          </div>
        </fieldset>
        <Field
          label="Descripción"
          htmlFor={`${id}-description`}
          hint="La idea, de dónde salió, qué quieres lograr."
        >
          <textarea
            id={`${id}-description`}
            className={`${input} min-h-28`}
            value={description}
            maxLength={5000}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <PhotoPicker
          photos={photos}
          onChange={setPhotos}
          onBusy={setUploading}
        />
      </section>

      {/* On a saved project they are edited on its page. */}
      {!initial && craft !== 'print3d' && (
        <section className={`${card} space-y-4 p-5`} aria-label="Patrones">
          <PatternList
            patterns={patterns}
            draft={patternDraft}
            onDraft={setPatternDraft}
            busy={saving}
            onChange={setPatterns}
            onUploading={setUploadingDocs}
          />
        </section>
      )}

      <section className={`${card} space-y-5 p-5`}>
        <PeoplePicker
          people={people}
          value={madeFor}
          onChange={setMadeFor}
          onAdd={add}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Empezaste" htmlFor={`${id}-start`}>
            <input
              id={`${id}-start`}
              type="date"
              className={input}
              value={startedAt}
              onChange={(e) => setStartedAt(e.target.value)}
            />
          </Field>
          <Field label="Fecha límite" htmlFor={`${id}-deadline`}>
            <input
              id={`${id}-deadline`}
              type="date"
              className={input}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </Field>
          <Field label="Terminaste" htmlFor={`${id}-end`}>
            <input
              id={`${id}-end`}
              type="date"
              className={input}
              value={finishedAt}
              onChange={(e) => setFinishedAt(e.target.value)}
            />
          </Field>
        </div>
        <Field
          label="Etiquetas"
          htmlFor={`${id}-tags`}
          hint="Para agrupar: «verano», «regalos»…"
        >
          <TagInput
            id={`${id}-tags`}
            tags={tags}
            suggestions={meta.tags}
            onChange={setTags}
          />
        </Field>
      </section>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={buttonPrimary} disabled={saving}>
          {saving ? 'Guardando…' : submitLabel}
        </button>
        <Link to={cancelTo} className={buttonSecondary}>
          Cancelar
        </Link>
      </div>
    </form>
  )
}
