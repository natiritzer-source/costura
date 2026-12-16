// Filament wound on its spool, seen up close, in its own colour (CO-79,
// CO-80): spools have no photos. It fills whatever box it is in.
import { useId } from 'react'

const NO_COLOR = '#a8a8a8'
// How tall one strand is, in the drawing's units.
const STRAND = 8

export default function SpoolArt({
  hex,
  className = 'block size-full',
}: {
  hex: string
  className?: string
}) {
  const id = useId()
  const color = hex || NO_COLOR
  return (
    <svg
      viewBox="0 0 200 150"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label={
        hex ? 'Filamento de ese color' : 'Filamento sin color cargado'
      }
    >
      <defs>
        {/* One round strand: shade at the edges, a shine near the top. */}
        <linearGradient id={`${id}-strand`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#000" stopOpacity="0.45" />
          <stop offset="22%" stopColor="#000" stopOpacity="0.05" />
          <stop offset="36%" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="52%" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="85%" stopColor="#000" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.5" />
        </linearGradient>
        <pattern
          id={`${id}-wound`}
          width="1000"
          height={STRAND}
          patternUnits="userSpaceOnUse"
        >
          <rect width="1000" height={STRAND} fill={color} />
          <rect width="1000" height={STRAND} fill={`url(#${id}-strand)`} />
        </pattern>
        {/* Light from the left; the far side of the spool falls in shadow. */}
        <linearGradient id={`${id}-light`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="55%" stopColor="#fff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <rect width="200" height="150" fill={`url(#${id}-wound)`} />
      <rect width="200" height="150" fill={`url(#${id}-light)`} />
    </svg>
  )
}
