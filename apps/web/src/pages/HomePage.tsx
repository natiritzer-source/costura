import { useEffect, useState } from 'react'
import { Alert, Container, Stack, Typography } from '@mui/material'
import { getHealth, type Health } from '../api/client.ts'

type State =
  { kind: 'loading' } | { kind: 'ok'; health: Health } | { kind: 'error' }

export default function HomePage() {
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    getHealth(controller.signal)
      .then((health) => setState({ kind: 'ok', health }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error)
          setState({ kind: 'error' })
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Stack spacing={3}>
        <Typography variant="h3" component="h1">
          Costura
        </Typography>
        <Typography color="text.secondary">
          El espacio de trabajo está listo. Las pantallas de la plataforma van
          en apps/web/src/pages.
        </Typography>
        {state.kind === 'loading' && (
          <Typography>Conectando con el server…</Typography>
        )}
        {state.kind === 'ok' && (
          <Alert severity="success" data-testid="server-status">
            Server conectado · versión {state.health.version}
          </Alert>
        )}
        {state.kind === 'error' && (
          <Alert severity="error" data-testid="server-status">
            No se pudo conectar con el server. Revisá que esté corriendo con npm
            run dev.
          </Alert>
        )}
      </Stack>
    </Container>
  )
}
