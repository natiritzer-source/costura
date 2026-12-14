import { Spool } from 'lucide-react'
import ItemCard from '../../components/ItemCard.tsx'
import {
  compositionText,
  metersLeft,
  num,
  stockText,
  thicknessText,
  yarnTitle,
} from './format.ts'
import type { Yarn } from './types.ts'

export default function YarnCard({
  yarn,
  view,
}: {
  yarn: Yarn
  view: 'list' | 'grid'
}) {
  const left = metersLeft(yarn)
  const stock = stockText(yarn)
  return (
    <ItemCard
      to={`/lanas/${yarn.id}`}
      title={yarnTitle(yarn)}
      lines={[
        [
          yarn.name ? yarn.brand : '',
          yarn.name ? yarn.color : '',
          yarn.dyeLot ? `lote ${yarn.dyeLot}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        yarn.thickness === null
          ? ''
          : `Grosor ${thicknessText(yarn.thickness)}`,
        compositionText(yarn.composition),
        left === null ? '' : stock,
      ]}
      badge={left === null ? stock || null : `${num(left)} m`}
      photo={yarn.photos[0]}
      icon={Spool}
      view={view}
    />
  )
}
