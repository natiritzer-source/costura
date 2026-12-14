import { useNavigate, useParams } from 'react-router-dom'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { updateYarn, useYarn } from '../features/yarns/api.ts'
import { yarnTitle } from '../features/yarns/format.ts'
import YarnForm from '../features/yarns/YarnForm.tsx'

export default function YarnEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const state = useYarn(id)
  if (state.kind === 'missing')
    return (
      <MissingItem title="Esta lana no existe" to="/lanas" label="Ir a Lanas" />
    )
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <>
          <h1 className="text-3xl font-bold tracking-tight">
            Editar {yarnTitle(state.item)}
          </h1>
          <YarnForm
            initial={state.item}
            submitLabel="Guardar cambios"
            cancelTo={`/lanas/${state.item.id}`}
            onSubmit={async (input) => {
              await updateYarn(state.item.id, input)
              navigate(`/lanas/${state.item.id}`)
            }}
          />
        </>
      )}
    </Page>
  )
}
