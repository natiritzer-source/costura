// How each project status reads and looks.
import type { Craft, ProjectStatus } from './types.ts'

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  idea: 'Idea',
  queued: 'En cola',
  ready: 'Listo para coser',
  inProgress: 'En curso',
  paused: 'Pausado',
  abandoned: 'Abandonado',
  done: 'Terminado',
}

// «Listo para coser» says otherwise for each kind of project.
export const statusLabel = (s: ProjectStatus, craft: Craft) =>
  s !== 'ready'
    ? STATUS_LABELS[s]
    : craft === 'print3d'
      ? 'Listo para imprimir'
      : craft === 'knitting'
        ? 'Listo para tejer'
        : STATUS_LABELS[s]

export const STATUS_CLASSES: Record<ProjectStatus, string> = {
  idea: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  queued:
    'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200',
  ready: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  inProgress: 'bg-brand-soft text-brand',
  paused: 'bg-stone-200 text-stone-800 dark:bg-stone-800 dark:text-stone-200',
  abandoned: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
  done: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
}
