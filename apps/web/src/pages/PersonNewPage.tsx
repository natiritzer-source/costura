import { useNavigate } from 'react-router-dom'
import { Page } from '../components/ui.tsx'
import PersonForm from '../features/people/PersonForm.tsx'
import { createPerson } from '../features/people/api.ts'

export default function PersonNewPage() {
  const navigate = useNavigate()
  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">
        Agregar persona o mascota
      </h1>
      <PersonForm
        submitLabel="Guardar"
        cancelTo="/medidas"
        onSave={async (input) => {
          const person = await createPerson(input)
          navigate(`/medidas/${person.id}`)
        }}
      />
    </Page>
  )
}
