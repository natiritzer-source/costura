import { Button, Container, Stack, Typography } from '@mui/material'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Stack spacing={2} alignItems="flex-start">
        <Typography variant="h4" component="h1">
          Esta página no existe
        </Typography>
        <Button component={Link} to="/" variant="contained">
          Volver al inicio
        </Button>
      </Stack>
    </Container>
  )
}
