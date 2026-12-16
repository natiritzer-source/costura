// «Pasar al inventario» (CO-37): a purchase bought goes into the stash. A fabric
// in one step: the meters go to its log (CO-42), or a quick fabric (CO-43) is
// made. A notion needs its category, so its form opens.
import { createFabric, toInput, updateFabric } from '../fabrics/api.ts'
import { quickFabric } from '../fabrics/quick.ts'
import type { Fabric } from '../fabrics/types.ts'
import type { Purchase } from '../projects/types.ts'

const today = () => new Date().toLocaleDateString('sv')

export type Stocked = {
  // What changes in the purchase: bought, and the fabric it now points to.
  change: Partial<Purchase>
  // A page to finish there, if any.
  open?: string
  message: string
}

export async function toStock(
  p: Pick<Purchase, 'text' | 'kind' | 'itemId' | 'meters' | 'price'>,
  fabrics: Fabric[],
): Promise<Stocked> {
  if (p.kind === 'notion')
    return {
      change: { done: true },
      open: '/merceria/nueva',
      message: 'Marcada como comprada. Completa la mercería.',
    }
  if (p.kind !== 'fabric')
    return { change: { done: true }, message: 'Marcada como comprada.' }

  const fabric = p.itemId ? fabrics.find((f) => f.id === p.itemId) : undefined
  if (!fabric) {
    const created = await createFabric({
      ...quickFabric({
        name: p.text,
        type: '',
        meters: p.meters,
        widthCm: null,
        wish: false,
      }),
      price: p.price,
    })
    return {
      change: { done: true, itemId: created.id },
      message: `«${p.text}» está en tus telas.`,
    }
  }
  if (fabric.wish) {
    // It was in the wish list: now you have it.
    await updateFabric(fabric.id, {
      ...toInput(fabric),
      wish: false,
      meters: p.meters ?? fabric.meters,
      price: p.price ?? fabric.price,
    })
    return {
      change: { done: true },
      message: `«${p.text}» salió de tu lista de deseos.`,
    }
  }
  if (p.meters === null)
    return {
      change: { done: true },
      open: `/telas/${fabric.id}`,
      message: 'Marcada como comprada. Anota los metros en la tela.',
    }
  await updateFabric(fabric.id, {
    ...toInput(fabric),
    log: [
      ...fabric.log,
      {
        id: crypto.randomUUID(),
        date: today(),
        kind: 'added',
        meters: p.meters,
        note: `Compra: ${p.text}`.slice(0, 200),
      },
    ],
  })
  return {
    change: { done: true },
    message: `Se sumaron los metros a «${p.text}».`,
  }
}
