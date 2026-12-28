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
import Select from './Select.tsx'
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
      className="flex items-center gap-2 font-title text-2xl font-bold tracking-tight text-ink"
    >
      <Scissors className="size-5 text-brand" aria-hidden />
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
        `flex items-center gap-3 rounded-full px-4 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
          isActive
            ? 'bg-brand text-brand-ink'
            : 'text-muted hover:bg-brand-soft hover:text-ink'
        }`
      }
    >
      <Icon className="size-5" aria-hidden />
      {label}
      {soon && <span className="ml-auto text-xs font-normal">pronto</span>}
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
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 overflow-y-auto px-4 py-6 lg:flex">
        <div className="px-4">
          <Logo />
        </div>
        <nav aria-label="Secciones" className="flex flex-col gap-4">
          {GROUPS.map((group) => (
            <div key={group.label ?? 'top'} className="flex flex-col gap-1">
              {group.label && (
                <p className="px-4 text-sm text-muted">{group.label}</p>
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
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-bg px-4 py-3 lg:hidden">
        <Logo />
        <Select
          label="Sección"
          className="ml-auto w-36 min-w-0"
          value={current.path}
          onChange={navigate}
        >
          {/* A section out of the menu is listed while you are in it. */}
          {[...GROUPS, { label: null, sections: [SETTINGS] }].map((group) => {
            const options = group.sections
              .filter((s) => !s.hidden || s === current)
              .map((s) => (
                <option key={s.path} value={s.path}>
                  {s.label}
                </option>
              ))
            return group.label ? (
              <optgroup key={group.label} label={group.label}>
                {options}
              </optgroup>
            ) : (
              options
            )
          })}
        </Select>
        <ThemeButton />
      </header>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
