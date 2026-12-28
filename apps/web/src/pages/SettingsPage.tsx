import { Download, Monitor, Moon, Sun } from 'lucide-react'
import { buttonSecondary, card } from '../components/classes.ts'
import { useTheme, type ThemeMode } from '../components/preferences.ts'
import Backups from '../components/Backups.tsx'
import TemplateSettings from '../features/projects/TemplateSettings.tsx'
import { Page } from '../components/ui.tsx'

const THEMES: [ThemeMode, string, typeof Sun][] = [
  ['light', 'Claro', Sun],
  ['dark', 'Oscuro', Moon],
  ['system', 'Como el sistema', Monitor],
]

export default function SettingsPage() {
  const [mode, setMode] = useTheme()
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Ajustes</h1>

      <section className={`${card} space-y-3 p-5`}>
        <h2 className="text-lg font-semibold">Apariencia</h2>
        <fieldset>
          <legend className="sr-only">Tema</legend>
          <div className="flex flex-wrap gap-2">
            {THEMES.map(([value, label, Icon]) => (
              <label
                key={value}
                className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 font-medium ${
                  mode === value
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-line bg-card'
                }`}
              >
                <input
                  type="radio"
                  name="theme"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                  className="sr-only"
                />
                <Icon className="size-5" aria-hidden />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <TemplateSettings />

      <Backups />

      <section className={`${card} space-y-3 p-5`}>
        <h2 className="text-lg font-semibold">Tus datos</h2>
        <p className="text-muted">
          Baja un archivo con todo lo que cargaste, para guardarlo donde
          quieras. Las fotos no van en el archivo: están en las copias de
          seguridad.
        </p>
        <a href="/api/export" download className={buttonSecondary}>
          <Download className="size-5" aria-hidden />
          Exportar tus datos
        </a>
      </section>
    </Page>
  )
}
