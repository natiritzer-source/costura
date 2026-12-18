// What is to buy in a project goes to the wishlist (CO-93): adding a wish from
// what was typed, and the name of a row's wish.
import { useState } from 'react'
import { createWish } from '../../wishes/api.ts'
import type { Wish, WishKind } from '../../wishes/types.ts'
import { findCover } from '../patterns.ts'
import { splitLink } from '../types.ts'

// «Agregar … por comprar»: a new wish with the name or the link typed.
export function useAddWish(kind: WishKind, onWishSaved: (w: Wish) => void) {
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function add(typed: string): Promise<Wish | null> {
    setError(null)
    setAdding(true)
    try {
      const { name, url } = splitLink(typed)
      // The picture of the shop's page, if it has one.
      const cover = url ? await findCover(url).catch(() => null) : null
      const wish = await createWish({
        kind,
        name,
        url,
        cover,
        bought: false,
        quantity: null,
      })
      onWishSaved(wish)
      return wish
    } catch (e) {
      setError(`No se pudo agregar a la wishlist: ${(e as Error).message}`)
      return null
    } finally {
      setAdding(false)
    }
  }
  return { add, adding, error }
}

export const wishName = (wish: Wish | undefined) =>
  wish ? wish.name : 'Deseo eliminado'
