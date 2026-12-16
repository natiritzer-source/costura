import { useNavigate } from 'react-router-dom'
import { Page } from '../components/ui.tsx'
import { createFilament } from '../features/filaments/api.ts'
import FilamentForm from '../features/filaments/FilamentForm.tsx'

export default function FilamentNewPage() {
  const navigate = useNavigate()
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Agregar filamento</h1>
      <FilamentForm
        submitLabel="Guardar filamento"
        cancelTo="/filamentos"
        onSubmit={async (input) => {
          const f = await createFilament(input)
          navigate(`/filamentos/${f.id}`)
        }}
      />
    </Page>
  )
}
