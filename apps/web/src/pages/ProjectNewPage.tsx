import { Page } from '../components/ui.tsx'
import ProjectScreen from '../features/projects/ProjectScreen.tsx'

export default function ProjectNewPage() {
  return (
    <Page>
      <ProjectScreen startEditing />
    </Page>
  )
}
