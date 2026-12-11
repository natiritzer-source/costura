import {
  Layers,
  Package,
  Ruler,
  Scroll,
  Shirt,
  ShoppingBasket,
  type LucideIcon,
} from 'lucide-react'

export type Section = {
  path: string
  label: string
  icon: LucideIcon
  soon?: string
}

// The app's sections, in menu order. `soon` describes a section not built yet.
export const SECTIONS: Section[] = [
  { path: '/telas', label: 'Telas', icon: Layers },
  {
    path: '/proyectos',
    label: 'Proyectos',
    icon: Shirt,
    soon: 'Planea cada prenda juntando un patrón con tus telas, y documenta el proceso con fotos, ajustes, tiempo y costo.',
  },
  {
    path: '/patrones',
    label: 'Patrones',
    icon: Scroll,
    soon: 'Tu biblioteca de patrones: talles, cuánta tela piden y qué tela tuya sirve para cada uno.',
  },
  {
    path: '/merceria',
    label: 'Mercería',
    icon: Package,
    soon: 'Cierres, botones, hilos, entretelas y elásticos, para no comprar repetido.',
  },
  {
    path: '/medidas',
    label: 'Medidas',
    icon: Ruler,
    soon: 'Tus medidas y las de quienes coses, a mano para elegir talle.',
  },
  {
    path: '/compras',
    label: 'Compras',
    icon: ShoppingBasket,
    soon: 'Lo que te falta para tus proyectos, para tener a mano en la tienda.',
  },
]
