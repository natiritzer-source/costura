import {
  ChartColumn,
  Disc3,
  House,
  Layers,
  ListChecks,
  Package,
  Ruler,
  Scroll,
  Settings,
  Shirt,
  Spool,
  type LucideIcon,
} from 'lucide-react'

export type Section = {
  path: string
  label: string
  icon: LucideIcon
  soon?: string
}
export type Group = { label: string | null; sections: Section[] }

export const HOME: Section = { path: '/', label: 'Inicio', icon: House }
export const SETTINGS: Section = {
  path: '/ajustes',
  label: 'Ajustes',
  icon: Settings,
}

// The menu, in order, like Threadloop's. `soon` describes a section not built yet.
export const GROUPS: Group[] = [
  { label: null, sections: [HOME] },
  {
    label: 'Inventario',
    sections: [
      { path: '/telas', label: 'Telas', icon: Layers },
      { path: '/lanas', label: 'Lanas', icon: Spool },
      { path: '/merceria', label: 'Mercería', icon: Package },
      { path: '/filamentos', label: 'Filamentos', icon: Disc3 },
    ],
  },
  {
    label: 'Costura',
    sections: [
      {
        path: '/proyectos',
        label: 'Proyectos',
        icon: Shirt,
      },
      {
        path: '/patrones',
        label: 'Patrones',
        icon: Scroll,
        soon: 'Tu biblioteca de patrones: los que tienes y los que deseas, en qué formato (papel, PDF, revista), cómo están (impreso, calcado, cortado, ajustado) y dónde los guardas.',
      },
      {
        path: '/tareas',
        label: 'Tareas y compras',
        icon: ListChecks,
      },
    ],
  },
  {
    label: 'Tú',
    sections: [
      {
        path: '/medidas',
        label: 'Medidas',
        icon: Ruler,
      },
      {
        path: '/estadisticas',
        label: 'Estadísticas',
        icon: ChartColumn,
        soon: 'Cuántos metros tienes de cada tipo de tela, cuánto gastaste y cuántos proyectos terminaste.',
      },
    ],
  },
]

export const SECTIONS: Section[] = [
  ...GROUPS.flatMap((g) => g.sections),
  SETTINGS,
]

// The section a path belongs to; Inicio only for «/» itself.
export const sectionFor = (pathname: string) =>
  SECTIONS.find((s) =>
    s.path === '/'
      ? pathname === '/'
      : pathname === s.path || pathname.startsWith(`${s.path}/`),
  ) ?? HOME
