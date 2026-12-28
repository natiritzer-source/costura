import { useNavigate } from 'react-router-dom'
import ImportFromLink from '../components/ImportFromLink.tsx'
import { Page } from '../components/ui.tsx'
import { createYarn } from '../features/yarns/api.ts'
import YarnForm from '../features/yarns/YarnForm.tsx'
import { importYarn } from '../features/yarns/importYarn.ts'

export default function YarnNewPage() {
  const navigate = useNavigate()
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Agregar lana</h1>
      <ImportFromLink item="la lana" read={importYarn}>
        {(prefill) => (
          <YarnForm
            prefill={prefill}
            submitLabel="Guardar lana"
            cancelTo="/lanas"
            onSubmit={async (input) => {
              const yarn = await createYarn(input)
              navigate(`/lanas/${yarn.id}`)
            }}
          />
        )}
      </ImportFromLink>
    </Page>
  )
}
