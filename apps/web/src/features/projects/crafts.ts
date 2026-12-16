// What kind of project it is (CO-74), how it reads and its icon.
import { Printer, Shirt, Spool, type LucideIcon } from 'lucide-react'
import type { Craft } from './types.ts'

export const CRAFT_LABELS: Record<Craft, string> = {
  sewing: 'Costura',
  knitting: 'Tejido',
  print3d: 'Impresión 3D',
}

export const CRAFT_ICONS: Record<Craft, LucideIcon> = {
  sewing: Shirt,
  knitting: Spool,
  print3d: Printer,
}
