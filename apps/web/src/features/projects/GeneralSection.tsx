// The first sections of a project (CO-87): General (name, kind, status,
// description, photos) and, in its own box, Organización: dates, tags,
// collection and «Para quién» (CO-92). Fields while editing; what they say, in the same
// place, while seeing.
import { useId, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Select from '../../components/Select.tsx'
import { TagInput } from '../../components/CommonFields.tsx'
import { card, input } from '../../components/classes.ts'
import Gallery from '../../components/photos/Gallery.tsx'
import PhotoPicker from '../../components/photos/PhotoPicker.tsx'
import { useMeta } from '../../lib/meta.ts'
import { usePeople } from '../people/api.ts'
import PeoplePicker from '../people/PeoplePicker.tsx'
import { sizeOf } from '../people/sizes.ts'
import { useCollections } from './collections.ts'
import { CRAFT_ICONS, CRAFT_LABELS } from './crafts.ts'
import { useEditing } from './editing.ts'
import { STATUS_CLASSES, statusLabel } from './statuses.ts'
import {
  CRAFTS,
  STATUSES,
  type ProjectInput,
  type ProjectStatus,
} from './types.ts'

type Props = {
  value: ProjectInput
  onChange: (change: Partial<ProjectInput>) => void
  onUploading: (uploading: boolean) => void
}

const day = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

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
      <label id={`${htmlFor}-label`} htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  )
}

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-3">
      <dt className="font-medium text-muted">{label}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  )
}

export default function GeneralSection({
  value,
  onChange,
  onUploading,
}: Props) {
  const editing = useEditing()
  return (
    <section className={`${card} space-y-5 p-5`} aria-label="General">
      <h2 className="text-lg font-semibold">General</h2>
      {editing ? (
        <Fields value={value} onChange={onChange} onUploading={onUploading} />
      ) : (
        <Summary value={value} />
      )}
    </section>
  )
}

export function OrganizationSection({
  value,
  onChange,
}: Pick<Props, 'value' | 'onChange'>) {
  const editing = useEditing()
  return (
    <section className={`${card} space-y-5 p-5`} aria-label="Organización">
      <h2 className="text-lg font-semibold">Organización</h2>
      {editing ? (
        <OrganizationFields value={value} onChange={onChange} />
      ) : (
        <OrganizationSummary value={value} />
      )}
    </section>
  )
}

function OrganizationSummary({ value: p }: { value: ProjectInput }) {
  const { people } = usePeople()
  const { collections } = useCollections()
  const madeFor = people.filter((x) => p.madeFor.includes(x.id))
  const collection = collections.find((c) => c.id === p.collectionId)
  const dates = [
    p.startedAt && ['Empezaste', day(p.startedAt)],
    p.deadline && ['Fecha límite', day(p.deadline)],
    p.finishedAt && ['Terminaste', day(p.finishedAt)],
  ].filter(Boolean) as [string, string][]
  return (
    <dl className="divide-y divide-line">
      <Row label="Para quién">
        {madeFor.length ? (
          <span className="flex flex-wrap gap-x-3">
            {madeFor.map((x) => {
              const size = sizeOf(x)
              return (
                <span key={x.id}>
                  <Link
                    to={`/medidas/${x.id}`}
                    className="text-brand underline"
                  >
                    {x.name}
                  </Link>
                  {size && (
                    <span className="text-sm text-muted"> ({size.text})</span>
                  )}
                </span>
              )
            })}
          </span>
        ) : (
          <span className="text-muted">Sin dato</span>
        )}
      </Row>
      {dates.map(([label, text]) => (
        <Row key={label} label={label}>
          {text}
        </Row>
      ))}
      {p.tags.length > 0 && <Row label="Etiquetas">{p.tags.join(', ')}</Row>}
      {collection && <Row label="Colección">{collection.name}</Row>}
    </dl>
  )
}

function Summary({ value: p }: { value: ProjectInput }) {
  const Icon = CRAFT_ICONS[p.craft]
  return (
    <div className={p.photos.length ? 'grid gap-6 lg:grid-cols-2' : ''}>
      {p.photos.length > 0 && (
        // The gallery fills this box.
        <div className="relative aspect-[4/3] self-start overflow-hidden rounded-2xl bg-brand-soft">
          <Gallery photos={p.photos} title={p.title} />
        </div>
      )}
      <dl className="divide-y divide-line">
        <Row label="Estado">
          <span
            className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_CLASSES[p.status]}`}
          >
            {statusLabel(p.status, p.craft)}
          </span>
        </Row>
        <Row label="Tipo">
          <span className="inline-flex items-center gap-2">
            <Icon className="size-4" aria-hidden />
            {CRAFT_LABELS[p.craft]}
          </span>
        </Row>
        {p.description && (
          <Row label="Descripción">
            <span className="whitespace-pre-line">{p.description}</span>
          </Row>
        )}
      </dl>
    </div>
  )
}

function Fields({ value: p, onChange, onUploading }: Props) {
  const id = useId()
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Field label="Título" htmlFor={`${id}-title`}>
            <input
              id={`${id}-title`}
              className={input}
              value={p.title}
              maxLength={120}
              required
              placeholder="Por ejemplo «Camisa de lino»"
              onChange={(e) => onChange({ title: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Estado" htmlFor={`${id}-status`}>
          <Select
            id={`${id}-status`}
            value={p.status}
            onChange={(v) => {
              const status = v as ProjectStatus
              const today = new Date().toLocaleDateString('sv')
              // Starting or finishing fills in the date if it was empty.
              onChange({
                status,
                ...(status === 'inProgress' && !p.startedAt
                  ? { startedAt: today }
                  : {}),
                ...(status === 'done' && !p.finishedAt
                  ? { finishedAt: today }
                  : {}),
              })
            }}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s, p.craft)}
              </option>
            ))}
          </Select>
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
                className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 ${p.craft === c ? 'border-brand bg-brand-soft' : 'border-line'}`}
              >
                <input
                  type="radio"
                  name={`${id}-craft`}
                  value={c}
                  checked={p.craft === c}
                  onChange={() => onChange({ craft: c })}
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
          value={p.description}
          maxLength={5000}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </Field>
      <PhotoPicker
        photos={p.photos}
        onChange={(photos) => onChange({ photos })}
        onBusy={onUploading}
      />
    </>
  )
}

function OrganizationFields({
  value: p,
  onChange,
}: Pick<Props, 'value' | 'onChange'>) {
  const id = useId()
  const meta = useMeta()
  const { collections } = useCollections()
  const { people, add } = usePeople()
  return (
    <>
      <PeoplePicker
        people={people}
        value={p.madeFor}
        onChange={(madeFor) => onChange({ madeFor })}
        onAdd={add}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ['startedAt', 'Empezaste'],
            ['deadline', 'Fecha límite'],
            ['finishedAt', 'Terminaste'],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} label={label} htmlFor={`${id}-${key}`}>
            <input
              id={`${id}-${key}`}
              type="date"
              className={input}
              value={p[key]}
              onChange={(e) => onChange({ [key]: e.target.value })}
            />
          </Field>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Field
            label="Etiquetas"
            htmlFor={`${id}-tags`}
            hint="Para agrupar: «verano», «regalos»…"
          >
            <TagInput
              id={`${id}-tags`}
              tags={p.tags}
              suggestions={meta.tags}
              onChange={(tags) => onChange({ tags })}
            />
          </Field>
        </div>
        {collections.length > 0 && (
          <Field label="Colección" htmlFor={`${id}-collection`}>
            <Select
              id={`${id}-collection`}
              value={p.collectionId ?? ''}
              onChange={(v) => onChange({ collectionId: v || null })}
            >
              <option value="">Sin colección</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.hidden ? ' (oculta)' : ''}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
    </>
  )
}
