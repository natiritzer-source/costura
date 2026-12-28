import { LayoutGrid, List } from 'lucide-react'
import Segmented from './Segmented.tsx'

export type View = 'list' | 'grid'

export default function ViewToggle({
  view,
  onChange,
}: {
  view: View
  onChange: (v: View) => void
}) {
  return (
    <Segmented
      label="Vista"
      value={view}
      options={[
        { value: 'list', label: 'Ver en lista', icon: List },
        { value: 'grid', label: 'Ver en cuadrícula', icon: LayoutGrid },
      ]}
      onChange={onChange}
    />
  )
}
