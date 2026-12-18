// What each kind of wish is called and counted in, and what projects need of
// a wish (CO-93). Pure functions, tested.
import type { Project } from '../projects/types.ts'
import type { Wish, WishKind } from './types.ts'

export const KIND_LABELS: Record<WishKind, string> = {
  fabric: 'Tela',
  yarn: 'Lana o hilo',
  notion: 'Mercería',
  filament: 'Filamento',
}

export const UNITS: Record<WishKind, string> = {
  fabric: 'm',
  yarn: 'ovillos',
  notion: 'unidades',
  filament: 'g',
}

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 2 })
export const amountText = (kind: WishKind, n: number) =>
  `${num(n)} ${UNITS[kind]}`

type Using = Pick<Project, 'id' | 'title' | 'fabrics' | 'notions'> &
  Partial<Pick<Project, 'filaments'>>

// The projects that use a wish, with what each row says it needs.
export function wishNeeds(
  wish: Pick<Wish, 'id'>,
  projects: Using[],
): { id: string; title: string; amount: number | null }[] {
  return projects.flatMap((p) =>
    [
      ...p.fabrics.map((r) => ({ wishId: r.wishId, amount: r.neededMeters })),
      ...p.notions.map((r) => ({ wishId: r.wishId, amount: r.neededAmount })),
      ...(p.filaments ?? []).map((r) => ({
        wishId: r.wishId,
        amount: r.neededGrams,
      })),
    ]
      .filter((r) => r.wishId === wish.id)
      .map((r) => ({ id: p.id, title: p.title, amount: r.amount })),
  )
}
