import { Disc3 } from 'lucide-react'
import ItemCard from '../../components/ItemCard.tsx'
import SpoolArt from './SpoolArt.tsx'
import { materialLabel } from './catalog.ts'
import { diameterText, filamentTitle, weightText } from './format.ts'
import { gramsLeft, isLow } from './stock.ts'
import type { Filament } from './types.ts'

export default function FilamentCard({
  filament: f,
  used = 0,
  view,
}: {
  filament: Filament
  // Grams used in projects.
  used?: number
  view: 'list' | 'grid'
}) {
  const left = gramsLeft(f, used)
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
        isLow(f, used) ? 'Queda poco' : '',
      ]}
      badge={left === null ? null : weightText(left)}
      photo={undefined}
      icon={Disc3}
      art={<SpoolArt hex={f.colorHex} />}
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
