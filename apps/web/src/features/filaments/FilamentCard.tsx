import { Disc3 } from 'lucide-react'
import ItemCard from '../../components/ItemCard.tsx'
import { materialLabel } from './catalog.ts'
import { diameterText, filamentTitle, weightText } from './format.ts'
import { gramsLeft, isLow } from './stock.ts'
import type { Filament } from './types.ts'

export default function FilamentCard({
  filament: f,
  view,
}: {
  filament: Filament
  view: 'list' | 'grid'
}) {
  const left = gramsLeft(f)
  return (
    <ItemCard
      to={`/filamentos/${f.id}`}
      title={filamentTitle(f)}
      lines={[
        [
          f.name ? materialLabel(f.material) : '',
          f.brand,
          f.name ? f.color : '',
        ]
          .filter(Boolean)
          .join(' · '),
        diameterText(f.diameter),
        isLow(f) ? 'Queda poco' : '',
      ]}
      badge={left === null ? null : weightText(left)}
      photo={f.photos[0]}
      icon={Disc3}
      view={view}
    />
  )
}

// A round sample of the spool's colour.
export function Swatch({
  hex,
  size = 'size-5',
}: {
  hex: string
  size?: string
}) {
  if (!hex) return null
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 rounded-full border border-line align-middle ${size}`}
      style={{ backgroundColor: hex }}
    />
  )
}
