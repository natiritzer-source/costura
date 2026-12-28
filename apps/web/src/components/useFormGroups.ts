// Which groups of a long form are open (components/FormGroup.tsx).
import { useState } from 'react'

export function useFormGroups<T extends string>(initial: Record<T, boolean>) {
  const [open, setOpen] = useState(initial)
  const set = (group: T, value: boolean) =>
    setOpen((current) => ({ ...current, [group]: value }))
  return {
    // The props of a <FormGroup>.
    group: (key: T) => ({
      open: open[key],
      onToggle: (value: boolean) => set(key, value),
    }),
    // Opens groups, to show an error inside.
    show: (...groups: T[]) => groups.forEach((g) => set(g, true)),
  }
}
