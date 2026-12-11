import { useNavigate } from 'react-router-dom'
import { Page } from '../components/ui.tsx'
import { createNotion } from '../features/notions/api.ts'
import NotionForm from '../features/notions/NotionForm.tsx'

export default function NotionNewPage() {
  const navigate = useNavigate()
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Agregar mercería</h1>
      <NotionForm
        submitLabel="Guardar"
        cancelTo="/merceria"
        onSubmit={async (input) => {
          const notion = await createNotion(input)
          navigate(`/merceria/${notion.id}`)
        }}
      />
    </Page>
  )
}
