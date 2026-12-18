// Fabrics marked as a wish (CO-43) move to the wishlist (CO-93): each becomes a
// wish, the projects that used it point to the wish, and the fabric goes. Runs
// when the server starts; once moved there is nothing left to move.
import type { FabricStore } from '../fabrics/store.ts'
import type { ProjectStore } from '../projects/store.ts'
import type { WishStore } from './store.ts'

export async function moveWishFabrics({
  fabrics,
  projects,
  wishes,
}: {
  fabrics: FabricStore
  projects: ProjectStore
  wishes: WishStore
}): Promise<number> {
  const old = (await fabrics.list()).filter(
    (f) => (f as { wish?: unknown }).wish === true,
  )
  for (const f of old) {
    const wish = await wishes.create({
      kind: 'fabric',
      name: (f.name || f.type || 'Tela').slice(0, 120),
      url: f.storeUrl,
      cover: f.photos[0]?.thumb ?? null,
      bought: false,
      quantity: f.meters,
    })
    for (const p of await projects.list()) {
      if (!p.fabrics.some((r) => r.fabricId === f.id)) continue
      const { id, createdAt: _c, updatedAt: _u, ...input } = p
      void _c
      void _u
      await projects.update(id, {
        ...input,
        fabrics: p.fabrics.map((r) =>
          r.fabricId === f.id ? { ...r, fabricId: null, wishId: wish.id } : r,
        ),
      })
    }
    await fabrics.remove(f.id)
  }
  return old.length
}
