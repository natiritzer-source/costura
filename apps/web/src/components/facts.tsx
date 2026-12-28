// The data an item's page shows (see Profile.tsx).
import type { ReactNode } from 'react'

export type Fact = {
  label: string
  value: ReactNode // nothing: the fact is left out
  source?: 'suggested' | 'mine'
  note?: ReactNode
  wide?: boolean // a line of its own
}

// One line of the card at the top: what is empty is left out.
export const joined = (
  ...parts: (string | number | false | null | undefined)[]
) => parts.filter(Boolean).join(' · ')

// The shop's name and its link.
export const storeLine = ({
  store,
  storeUrl,
}: {
  store: string
  storeUrl: string
}): ReactNode =>
  (store || storeUrl) && (
    <>
      {store}
      {store && storeUrl && ' · '}
      {storeUrl && (
        <a
          href={storeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand underline"
        >
          Ver en la tienda
        </a>
      )}
    </>
  )

export const notesFact = (notes: string): Fact => ({
  label: 'Notas',
  value: notes && <span className="whitespace-pre-line">{notes}</span>,
  wide: true,
})
