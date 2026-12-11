import { useNavigate, useParams } from 'react-router-dom'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { updateNotion, useNotion } from '../features/notions/api.ts'
import { notionTitle } from '../features/notions/format.ts'
import NotionForm from '../features/notions/NotionForm.tsx'

export default function NotionEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const state = useNotion(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Esta mercería no existe"
        to="/merceria"
        label="Ir a Mercería"
      />
    )
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <>
          <h1 className="text-3xl font-bold tracking-tight">
            Editar {notionTitle(state.item)}
          </h1>
          <NotionForm
            initial={state.item}
            submitLabel="Guardar cambios"
            cancelTo={`/merceria/${state.item.id}`}
            onSubmit={async (input) => {
              await updateNotion(state.item.id, input)
              navigate(`/merceria/${state.item.id}`)
            }}
          />
        </>
      )}
    </Page>
  )
}
