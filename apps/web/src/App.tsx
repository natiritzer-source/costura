import { I18nProvider } from 'react-aria-components'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes/router.tsx'

// HeroUI's own texts (for screen readers, mostly) come in Spanish too.
export default function App() {
  return (
    <I18nProvider locale="es-ES">
      <RouterProvider router={router} />
    </I18nProvider>
  )
}
