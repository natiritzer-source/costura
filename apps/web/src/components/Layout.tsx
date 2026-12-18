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
import { GROUPS, SETTINGS, sectionFor, type Section } from './sections.ts'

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
      to="/"
      className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-brand-ink">
        <Scissors className="size-4" aria-hidden />
      </span>
      Costura
    </Link>
  )
}

function NavItem({ section }: { section: Section }) {
  const { path, label, icon: Icon, soon } = section
  return (
    <NavLink
      to={path}
      end={path === '/'}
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
        <span className="ml-auto text-xs font-normal text-muted">pronto</span>
      )}
    </NavLink>
  )
}

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const current = sectionFor(location.pathname)

  return (
    <div className="min-h-dvh lg:flex">
      {/* Computer: fixed sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-5 overflow-y-auto border-r border-line bg-card px-4 py-5 lg:flex">
        <Logo />
        <nav aria-label="Secciones" className="flex flex-col gap-4">
          {GROUPS.map((group) => (
            <div key={group.label ?? 'top'} className="flex flex-col gap-1">
              {group.label && (
                <p className="px-3 text-xs font-semibold tracking-wide text-muted uppercase">
                  {group.label}
                </p>
              )}
              {group.sections
                .filter((s) => !s.hidden)
                .map((s) => (
                  <NavItem key={s.path} section={s} />
                ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2">
          <div className="flex-1">
            <NavItem section={SETTINGS} />
          </div>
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
          className="ml-auto min-w-0 rounded-lg border border-line bg-card px-3 py-2 font-medium text-brand"
          value={current.path}
          onChange={(e) => navigate(e.target.value)}
        >
          {GROUPS.map((group) =>
            group.label ? (
              <optgroup key={group.label} label={group.label}>
                {group.sections
                  .filter((s) => !s.hidden)
                  .map((s) => (
                    <option key={s.path} value={s.path}>
                      {s.label}
                    </option>
                  ))}
              </optgroup>
            ) : (
              group.sections
                .filter((s) => !s.hidden)
                .map((s) => (
                  <option key={s.path} value={s.path}>
                    {s.label}
                  </option>
                ))
            ),
          )}
          <option value={SETTINGS.path}>{SETTINGS.label}</option>
        </select>
        <ThemeButton />
      </header>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
