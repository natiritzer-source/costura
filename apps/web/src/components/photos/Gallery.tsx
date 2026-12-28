import { useState } from 'react'
import { Layers, type LucideIcon } from 'lucide-react'
import { fileUrl } from '../../lib/api.ts'
import type { Photo } from '../common.ts'

export default function Gallery({
  photos,
  title,
  icon: Icon = Layers,
}: {
  photos: Photo[]
  title: string
  // Shown when there are no photos.
  icon?: LucideIcon
}) {
  const [index, setIndex] = useState(0)
  const current = photos[Math.min(index, photos.length - 1)]
  if (!current) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-brand-soft text-brand/60">
        <Icon className="size-12" aria-hidden />
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <img
        src={fileUrl(current.full)}
        alt={title}
        className="aspect-[4/3] w-full rounded-2xl object-cover"
      />
      {photos.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto">
          {photos.map((p, i) => (
            <li key={p.full}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={p === current}
                className={`size-16 overflow-hidden rounded-xl border-2 ${p === current ? 'border-brand' : 'border-transparent'}`}
              >
                <img
                  src={fileUrl(p.thumb)}
                  alt=""
                  className="size-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
