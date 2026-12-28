import { useNavigate, useSearchParams } from 'react-router-dom'
import { addToProject } from '../features/projects/api.ts'
import ImportFromLink from '../components/ImportFromLink.tsx'
import { Page } from '../components/ui.tsx'
import { createNotion } from '../features/notions/api.ts'
import NotionForm from '../features/notions/NotionForm.tsx'
import { importNotion } from '../features/notions/importNotion.ts'

export default function NotionNewPage() {
  const navigate = useNavigate()
  // Opened from a project's «Crear … nueva»: add it there and go back.
  const [params] = useSearchParams()
  const projectId = params.get('proyecto')
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Agregar mercería</h1>
      <ImportFromLink item="la mercería" read={importNotion}>
        {(prefill) => (
          <NotionForm
            prefill={prefill}
            submitLabel="Guardar"
            cancelTo={projectId ? `/proyectos/${projectId}` : '/merceria'}
            onSubmit={async (input) => {
              const notion = await createNotion(input)
              if (
                projectId &&
                (await addToProject(projectId, 'notion', notion.id))
              )
                return navigate(`/proyectos/${projectId}`)
              navigate(`/merceria/${notion.id}`)
            }}
          />
        )}
      </ImportFromLink>
    </Page>
  )
}
