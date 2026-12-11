import { Link } from 'react-router-dom'
import { buttonPrimary } from '../components/classes.ts'
import { Page } from '../components/ui.tsx'

export default function NotFoundPage() {
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">
        Esta página no existe
      </h1>
      <Link to="/telas" className={buttonPrimary}>
        Volver al inicio
      </Link>
    </Page>
  )
}
