// The picture and link tools of a row in a project's section (CO-87).
import { useState } from 'react'
import { ErrorMessage } from '../../../components/ui.tsx'
import {
  AdjustCover,
  CoverButton,
  EditButton,
  NameAndLink,
} from '../LinkedTools.tsx'
import type { Linked } from '../types.ts'

// Picture and link of a row, with the row being edited and its error.
export function useLinkTools(busy: boolean) {
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState<{ row: string; text: string } | null>(null)
  const closeEditing = () => {
    setEditing(null)
    setError(null)
  }
  // Picture and link of a row: two buttons for its line, and what the pencil
  // opens, below. What is linked to the stash has its own name and photos.
  function linkTools(
    row: string,
    item: Linked & { name: string },
    set: (change: <T extends Linked & { name: string }>(cur: T) => T) => void,
    inStash = false,
  ) {
    const failed = (text: string | null) =>
      setError(text === null ? null : { row, text })
    return {
      buttons: (!inStash || item.url) && (
        <>
          {!inStash && (
            <CoverButton
              name={item.name}
              disabled={busy}
              onCover={(cover) => set((cur) => ({ ...cur, cover }))}
            />
          )}
          <EditButton
            label={`Editar ${item.name}`}
            title={inStash ? 'Editar el link' : 'Editar nombre y link'}
            open={editing === row}
            onClick={() => setEditing(editing === row ? null : row)}
          />
        </>
      ),
      panel: (
        <>
          {editing === row && (
            <div className="flex flex-wrap items-end gap-2">
              <NameAndLink
                item={item}
                nameLabel={inStash ? undefined : 'Nombre'}
                linkLabel="Link de la tienda"
                onChange={set}
                onError={failed}
              />
              {!inStash && (
                <AdjustCover
                  name={item.name}
                  cover={item.cover}
                  disabled={busy}
                  onCover={(cover) => set((cur) => ({ ...cur, cover }))}
                />
              )}
            </div>
          )}
          {error?.row === row && <ErrorMessage>{error.text}</ErrorMessage>}
        </>
      ),
    }
  }
  return { linkTools, closeEditing }
}
