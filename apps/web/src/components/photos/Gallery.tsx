import { useState } from 'react'
import { Layers, type LucideIcon } from 'lucide-react'
import { fileUrl } from '../../lib/api.ts'
import type { Photo } from '../common.ts'

// It fills the box it is in, which has to be `relative`; the other photos are chosen on its lower edge.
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
      <div className="absolute inset-0 flex items-center justify-center text-brand/60">
        <Icon className="size-12" aria-hidden />
      </div>
    )
  }
  return (
    <>
      <img
        src={fileUrl(current.full)}
        alt={title}
        className="absolute inset-0 size-full object-cover"
      />
      {photos.length > 1 && (
        <ul className="absolute inset-x-0 bottom-0 flex gap-2 overflow-x-auto p-3 pb-4 sm:pb-3 sm:pl-5">
          {photos.map((p, i) => (
            <li key={p.full}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={p === current}
                className={`block size-12 overflow-hidden rounded-xl border-2 bg-card ${p === current ? 'border-brand' : 'border-card'}`}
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
    </>
  )
}
