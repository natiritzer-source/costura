import { Link, Outlet } from 'react-router-dom'

export default function Layout() {
  return (
    <>
      <header className="border-b border-stone-200 bg-white">
        <nav className="mx-auto flex max-w-3xl items-center gap-6 px-4 py-3">
          <Link to="/telas" className="text-lg font-semibold text-brand">
            Costura
          </Link>
          <Link to="/telas" className="text-stone-700 hover:text-brand">
            Mis telas
          </Link>
        </nav>
      </header>
      <Outlet />
    </>
  )
}
