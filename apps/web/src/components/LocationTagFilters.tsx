// «Dónde lo guardas» and «Etiqueta» filters, built from the items on the list.
// Only shown when there is something to choose.
import Select from './Select.tsx'
import { filter } from './classes.ts'
import type { Common } from './common.ts'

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
          <label
            className="sr-only"
            id="filter-location-label"
            htmlFor="filter-location"
          >
            Dónde lo guardas
          </label>
          <Select
            id="filter-location"
            className={filter}
            value={location}
            onChange={(v) => onChange({ location: v })}
          >
            <option value="">Cualquier lugar</option>
            {locations.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>
        </>
      )}
      {tags.length > 0 && (
        <>
          <label className="sr-only" id="filter-tag-label" htmlFor="filter-tag">
            Etiqueta
          </label>
          <Select
            id="filter-tag"
            className={filter}
            value={tag}
            onChange={(v) => onChange({ tag: v })}
          >
            <option value="">Todas las etiquetas</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </>
      )}
    </>
  )
}
