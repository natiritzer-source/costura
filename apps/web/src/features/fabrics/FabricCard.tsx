import { Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fileUrl } from './api.ts'
import { WEIGHT_LABELS } from './catalog.ts'
import { compositionText, fabricTitle, sizeText, typeLabel } from './format.ts'
import type { Fabric } from './types.ts'

const meters = (m: number) =>
  `${m.toLocaleString('es', { maximumFractionDigits: 2 })} m`

function Cover({ fabric, className }: { fabric: Fabric; className: string }) {
  const photo = fabric.photos[0]
  return (
    <div className={`relative overflow-hidden bg-brand-soft ${className}`}>
      {photo ? (
        <img
          src={fileUrl(photo.thumb)}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-brand/60">
          <Layers className="size-8" aria-hidden />
        </div>
      )}
      {fabric.meters !== null && (
        <span className="absolute top-2 right-2 rounded-full bg-card/90 px-2.5 py-0.5 text-sm font-semibold text-ink shadow-sm">
          {meters(fabric.meters)}
        </span>
      )}
    </div>
  )
}

function Facts({ fabric }: { fabric: Fabric }) {
  const lines = [
    typeLabel(fabric.type) +
      (fabric.color && fabric.name ? ` · ${fabric.color}` : ''),
    compositionText(fabric.composition),
    [sizeText(fabric), fabric.weight ? WEIGHT_LABELS[fabric.weight] : '']
      .filter(Boolean)
      .join(' · '),
  ].filter(Boolean)
  return (
    <ul className="space-y-0.5 text-sm text-muted">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  )
}

export default function FabricCard({
  fabric,
  view,
}: {
  fabric: Fabric
  view: 'list' | 'grid'
}) {
  const title = fabricTitle(fabric)
  const base =
    'group overflow-hidden rounded-xl border border-line bg-card transition hover:border-brand focus-visible:outline-2 focus-visible:outline-brand'
  if (view === 'grid') {
    return (
      <Link
        to={`/telas/${fabric.id}`}
        className={`${base} flex w-full flex-col`}
      >
        <Cover fabric={fabric} className="aspect-[4/3]" />
        <div className="space-y-1 p-3">
          <h2 className="leading-snug font-semibold">{title}</h2>
          <Facts fabric={fabric} />
        </div>
      </Link>
    )
  }
  return (
    <Link to={`/telas/${fabric.id}`} className={`${base} flex min-h-32 w-full`}>
      <div className="min-w-0 flex-1 space-y-1.5 p-4">
        <h2 className="text-lg leading-snug font-semibold">{title}</h2>
        <Facts fabric={fabric} />
      </div>
      <Cover fabric={fabric} className="w-32 shrink-0 sm:w-44" />
    </Link>
  )
}
