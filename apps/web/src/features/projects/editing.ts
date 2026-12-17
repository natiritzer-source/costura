// Whether the project screen is being edited (CO-87). The shared controls of
// its sections read it: while seeing, fields show as text and the buttons to
// add, remove or upload are not there. Anywhere else it is true, so «Tareas y
// compras» works as always.
import { createContext, useContext, useEffect } from 'react'

export const EditingContext = createContext(true)

export const useEditing = () => useContext(EditingContext)

// What is written in a list of the screen and not added yet (CO-87), so
// «Guardar» adds it and leaving asks. Anywhere else nothing listens.
export type TypedKind = 'other' | 'piece' | 'task' | 'purchase'
export const TypedContext = createContext<
  (kind: TypedKind, text: string) => void
>(() => undefined)

export function useReportTyped(kind: TypedKind | null, text: string) {
  const report = useContext(TypedContext)
  useEffect(() => {
    if (!kind) return
    report(kind, text)
    return () => report(kind, '')
  }, [kind, text, report])
}
