import { Layers } from 'lucide-react'
import ItemCard from '../../components/ItemCard.tsx'
import { WEIGHT_LABELS } from './catalog.ts'
import { compositionText, fabricTitle, sizeText, typeLabel } from './format.ts'
import type { Fabric } from './types.ts'

const meters = (m: number) =>
  `${m.toLocaleString('es', { maximumFractionDigits: 2 })} m`

export default function FabricCard({
  fabric,
  view,
}: {
  fabric: Fabric
  view: 'list' | 'grid'
}) {
  return (
    <ItemCard
      to={`/telas/${fabric.id}`}
      title={fabricTitle(fabric)}
      lines={[
        typeLabel(fabric.type) +
          (fabric.color && fabric.name ? ` · ${fabric.color}` : ''),
        compositionText(fabric.composition),
        [sizeText(fabric), fabric.weight ? WEIGHT_LABELS[fabric.weight] : '']
          .filter(Boolean)
          .join(' · '),
      ]}
      badge={fabric.meters !== null ? meters(fabric.meters) : null}
      photo={fabric.photos[0]}
      icon={Layers}
      view={view}
    />
  )
}
