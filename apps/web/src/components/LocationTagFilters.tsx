// «Dónde lo guardas» and «Etiqueta» filters, built from the items on the list.
// Only shown when there is something to choose.
import type { Common } from './common.ts'

const select =
  'rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink'
const unique = (values: string[]) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))

type Props = {
  items: Pick<Common, 'location' | 'tags'>[]
  location: string
  tag: string
  onChange: (change: { location?: string; tag?: string }) => void
}

export default function LocationTagFilters({
  items,
  location,
  tag,
  onChange,
}: Props) {
  const locations = unique(items.map((i) => i.location))
  const tags = unique(items.flatMap((i) => i.tags))
  return (
    <>
      {locations.length > 0 && (
        <>
          <label className="sr-only" htmlFor="filter-location">
            Dónde lo guardas
          </label>
          <select
            id="filter-location"
            className={select}
            value={location}
            onChange={(e) => onChange({ location: e.target.value })}
          >
            <option value="">Cualquier lugar</option>
            {locations.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </>
      )}
      {tags.length > 0 && (
        <>
          <label className="sr-only" htmlFor="filter-tag">
            Etiqueta
          </label>
          <select
            id="filter-tag"
            className={select}
            value={tag}
            onChange={(e) => onChange({ tag: e.target.value })}
          >
            <option value="">Todas las etiquetas</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </>
      )}
    </>
  )
}
