// Ajustes: rename and delete the task templates (CO-33). They are made from a
// project's tasks, with «Guardar como preestablecidas».
import { useState } from 'react'
import { card } from '../../components/classes.ts'
import { ErrorMessage } from '../../components/ui.tsx'
import { Remove, SavedInput } from './RowInputs.tsx'
import { deleteTemplate, updateTemplate, useTemplates } from './templates.ts'

export default function TemplateSettings() {
  const { templates, error: loadError, reload } = useTemplates()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await reload()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`${card} space-y-3 p-5`}>
      <h2 className="text-lg font-semibold">Tareas preestablecidas</h2>
      <p className="text-muted">
        {templates.length
          ? 'Las usas desde las tareas de cada proyecto.'
          : 'Todavía no tienes. En un proyecto, escribe sus tareas y elige «Guardar como preestablecidas».'}
      </p>
      <ul className="space-y-2">
        {templates.map((t) => (
          <li key={t.id} className="flex items-end gap-2">
            <SavedInput
              label={`${t.tasks.length === 1 ? '1 tarea' : `${t.tasks.length} tareas`}: ${t.tasks.slice(0, 3).join(', ')}${t.tasks.length > 3 ? '…' : ''}`}
              className="flex-1"
              value={t.name}
              maxLength={80}
              onSave={(name) => {
                if (!name.trim()) return false
                void run(() =>
                  updateTemplate(t.id, { name: name.trim(), tasks: t.tasks }),
                )
              }}
            />
            <Remove
              label={`Borrar ${t.name}`}
              busy={busy}
              onClick={() => void run(() => deleteTemplate(t.id))}
            />
          </li>
        ))}
      </ul>
      {(error ?? loadError) && (
        <ErrorMessage>{error ?? loadError}</ErrorMessage>
      )}
    </section>
  )
}
