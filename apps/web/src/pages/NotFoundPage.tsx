import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-6 py-16">
      <h1 className="text-3xl font-semibold">Esta página no existe</h1>
      <Link
        to="/"
        className="inline-block rounded-md bg-brand px-4 py-2 font-medium text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Volver al inicio
      </Link>
    </main>
  )
}
