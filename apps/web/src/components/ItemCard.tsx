// A card on a stash list (fabrics, notions, yarns): photo or icon cut with pinking
// shears, title, a few lines of facts and the amount. In a list or a grid.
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
  // A scrap: its badge stands out from the ones with an amount.
  scrap?: boolean
  photo: Photo | undefined
  icon: LucideIcon
  // Drawn instead of the photo or the icon (a filament's spool).
  art?: ReactNode
  view: 'list' | 'grid'
}

function Cover({
  photo,
  icon: Icon,
  art,
  className,
}: Pick<Props, 'photo' | 'icon' | 'art'> & { className: string }) {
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
    </div>
  )
}

export default function ItemCard({
  to,
  title,
  lines,
  badge,
  scrap,
  photo,
  icon,
  art,
  view,
}: Props) {
  const base =
    'group w-full overflow-hidden rounded-2xl border border-line bg-card transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'
  // The amount is not said twice: it goes in the badge.
  const facts = (
    <ul className="space-y-0.5 text-sm text-muted">
      {lines
        .filter((l) => l && l !== badge)
        .map((line) => (
          <li key={line}>{line}</li>
        ))}
    </ul>
  )
  const amount = badge && (
    <span
      className={`mt-auto self-start rounded-full px-3 py-0.5 text-sm font-semibold ${scrap ? 'bg-blush text-blush-ink' : 'bg-brand-soft text-ink'}`}
    >
      {badge}
    </span>
  )
  if (view === 'grid') {
    return (
      <Link to={to} className={`${base} flex flex-col`}>
        <Cover
          photo={photo}
          icon={icon}
          art={art}
          className="pinked aspect-[4/3] shrink-0"
        />
        <div className="flex flex-1 flex-col gap-2 p-4 pt-3">
          <h2 className="leading-snug font-semibold group-hover:text-brand">
            {title}
          </h2>
          {facts}
          {amount}
        </div>
      </Link>
    )
  }
  return (
    <Link to={to} className={`${base} flex min-h-32`}>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        <h2 className="text-lg leading-snug font-semibold group-hover:text-brand">
          {title}
        </h2>
        {facts}
        {amount}
      </div>
      <Cover
        photo={photo}
        icon={icon}
        art={art}
        className="pinked-left w-32 shrink-0 sm:w-44"
      />
    </Link>
  )
}
