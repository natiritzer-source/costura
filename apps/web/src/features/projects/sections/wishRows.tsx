// Rows of a project that are a wish of the wishlist (CO-93): what you will buy
// goes there, and the row shows it.
import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonSecondary } from '../../../components/classes.ts'
import { ErrorMessage } from '../../../components/ui.tsx'
import { setBought, updateWish } from '../../wishes/api.ts'
import { toInput } from '../../../lib/api.ts'
import { CoverButton } from '../LinkedTools.tsx'
import type { Wish } from '../../wishes/types.ts'
import { useEditing } from '../editing.ts'
import { Status } from './shared.tsx'

export function WishName({ wish }: { wish: Wish | undefined }) {
  return wish ? (
    <Link to="/wishlist" className="text-brand underline">
      {wish.name}
    </Link>
  ) : (
    <span className="text-muted">Deseo eliminado</span>
  )
}

// Bought, or how much is still to buy.
export function WishStatus({
  wish,
  toBuy,
  unit,
}: {
  wish: Wish | undefined
  toBuy: number | null
  unit: string
}) {
  if (!wish) return null
  if (wish.bought)
    return <p className="text-sm font-medium text-brand">Comprada</p>
  return <Status unit={unit} left={null} missing={null} toBuy={toBuy ?? 0} />
}

// «La compré»: the wish is checked in the wishlist. Nothing goes to the stash:
// link the row to what you load there.
export function BoughtButton({
  wish,
  busy,
  onWishSaved,
}: {
  wish: Wish | undefined
  busy: boolean
  onWishSaved: (w: Wish) => void
}) {
  const editing = useEditing()
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!editing || !wish || wish.bought) return null
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={buttonSecondary}
        disabled={busy || working}
        onClick={async () => {
          setError(null)
          setWorking(true)
          try {
            onWishSaved(await setBought(wish, true))
          } catch (e) {
            setError(`No se pudo marcar como comprada: ${(e as Error).message}`)
          } finally {
            setWorking(false)
          }
        }}
      >
        <ShoppingBag className="size-4" aria-hidden />
        La compré
      </button>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </div>
  )
}

// «Subir foto» of a row to buy: the photo is the wish's, saved in the wishlist.
export function WishPhotoButton({
  wish,
  busy,
  onWishSaved,
}: {
  wish: Wish | undefined
  busy: boolean
  onWishSaved: (w: Wish) => void
}) {
  const [error, setError] = useState<string | null>(null)
  if (!wish) return null
  return (
    <>
      <CoverButton
        name={wish.name}
        disabled={busy}
        onCover={(cover) => {
          setError(null)
          updateWish(wish.id, { ...toInput(wish), cover })
            .then(onWishSaved)
            .catch((e: Error) =>
              setError(`No se pudo guardar la foto: ${e.message}`),
            )
        }}
      />
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </>
  )
}
