import { useNavigate } from 'react-router-dom'
import { Page } from '../components/ui.tsx'
import { createFabric } from '../features/fabrics/api.ts'
import FabricForm from '../features/fabrics/FabricForm.tsx'

export default function FabricNewPage() {
  const navigate = useNavigate()
  return (
    <Page>
      <h1 className="text-3xl font-semibold">Agregar tela</h1>
      <FabricForm
        submitLabel="Guardar tela"
        cancelTo="/telas"
        onSubmit={async (input) => {
          const fabric = await createFabric(input)
          navigate(`/telas/${fabric.id}`)
        }}
      />
    </Page>
  )
}
