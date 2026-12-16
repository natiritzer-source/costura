// A card on a stash list (fabrics, notions, yarns): photo or icon, a badge with the
// amount, title and a few lines of facts. In a list or a grid.
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fileUrl } from '../lib/api.ts'
import type { Photo } from './common.ts'

type Props = {
  to: string
  title: string
  lines: string[]
  badge: string | null
  photo: Photo | undefined
  icon: LucideIcon
  // Drawn instead of the photo or the icon (a filament's spool).
  art?: ReactNode
  view: 'list' | 'grid'
}

function Cover({
  photo,
  badge,
  icon: Icon,
  art,
  className,
}: Pick<Props, 'photo' | 'badge' | 'icon' | 'art'> & { className: string }) {
  return (
    <div className={`relative overflow-hidden bg-brand-soft ${className}`}>
      {art ? (
        <div className="absolute inset-0">{art}</div>
      ) : photo ? (
        <img
          src={fileUrl(photo.thumb)}
          alt=""
          loading="lazy"
          // Out of the flow, so the shape of the photo never sets the height of the card.
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-brand/60">
          <Icon className="size-8" aria-hidden />
        </div>
      )}
      {badge && (
        <span className="absolute top-2 right-2 rounded-full bg-card/90 px-2.5 py-0.5 text-sm font-semibold text-ink shadow-sm">
          {badge}
        </span>
      )}
    </div>
  )
}

export default function ItemCard({
  to,
  title,
  lines,
  badge,
  photo,
  icon,
  art,
  view,
}: Props) {
  const base =
    'group w-full overflow-hidden rounded-xl border border-line bg-card transition hover:border-brand focus-visible:outline-2 focus-visible:outline-brand'
  const facts = (
    <ul className="space-y-0.5 text-sm text-muted">
      {lines.filter(Boolean).map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  )
  if (view === 'grid') {
    return (
      <Link to={to} className={`${base} flex flex-col`}>
        <Cover
          photo={photo}
          badge={badge}
          icon={icon}
          art={art}
          className="aspect-[4/3]"
        />
        <div className="space-y-1 p-3">
          <h2 className="leading-snug font-semibold">{title}</h2>
          {facts}
        </div>
      </Link>
    )
  }
  return (
    <Link to={to} className={`${base} flex min-h-32`}>
      <div className="min-w-0 flex-1 space-y-1.5 p-4">
        <h2 className="text-lg leading-snug font-semibold">{title}</h2>
        {facts}
      </div>
      <Cover
        photo={photo}
        badge={badge}
        icon={icon}
        art={art}
        className="w-32 shrink-0 sm:w-44"
      />
    </Link>
  )
}
