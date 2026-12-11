import { Monitor, Moon, Scissors, Sun } from 'lucide-react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { iconButton } from './classes.ts'
import { nextTheme, useTheme, type ThemeMode } from './preferences.ts'
import { SECTIONS } from './sections.ts'

const THEME_LABEL: Record<ThemeMode, string> = {
  light: 'Modo claro',
  dark: 'Modo oscuro',
  system: 'Modo del sistema',
}
const THEME_ICON = { light: Sun, dark: Moon, system: Monitor }

function ThemeButton() {
  const [mode, setMode] = useTheme()
  const Icon = THEME_ICON[mode]
  const next = nextTheme(mode)
  return (
    <button
      type="button"
      className={iconButton}
      onClick={() => setMode(next)}
      aria-label={`${THEME_LABEL[mode]}. Cambiar a ${THEME_LABEL[next].toLowerCase()}`}
      title={THEME_LABEL[mode]}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  )
}

function Logo() {
  return (
    <Link
      to="/telas"
      className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-brand-ink">
        <Scissors className="size-4" aria-hidden />
      </span>
      Costura
    </Link>
  )
}

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const current =
    SECTIONS.find((s) => location.pathname.startsWith(s.path)) ?? SECTIONS[0]

  return (
    <div className="min-h-dvh lg:flex">
      {/* Computer: fixed sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-line bg-card px-4 py-5 lg:flex">
        <Logo />
        <nav aria-label="Secciones" className="flex flex-col gap-1">
          {SECTIONS.map(({ path, label, icon: Icon, soon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 font-medium ${
                  isActive
                    ? 'bg-brand-soft text-brand'
                    : 'text-muted hover:bg-brand-soft hover:text-ink'
                }`
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
              {soon && (
                <span className="ml-auto text-xs font-normal text-muted">
                  pronto
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto">
          <ThemeButton />
        </div>
      </aside>

      {/* Phone and tablet: top bar with the section menu */}
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-card/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <Logo />
        <label className="sr-only" htmlFor="section-menu">
          Sección
        </label>
        <select
          id="section-menu"
          className="ml-auto rounded-lg border border-line bg-card px-3 py-2 font-medium text-brand"
          value={current.path}
          onChange={(e) => navigate(e.target.value)}
        >
          {SECTIONS.map((s) => (
            <option key={s.path} value={s.path}>
              {s.label}
            </option>
          ))}
        </select>
        <ThemeButton />
      </header>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
