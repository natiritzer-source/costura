// The patterns of a sewing or knitting project (CO-87).
import PatternList from '../PatternList.tsx'
import { Section, type SectionProps } from './shared.tsx'

export default function PatternsSection({
  project,
  busy,
  save,
  draft,
  onDraft,
  onUploading,
}: Omit<SectionProps, 'projects'> & {
  // A pattern's name or link typed and not added yet; saving counts it.
  draft: string
  onDraft: (text: string) => void
  onUploading?: (uploading: boolean) => void
}) {
  return (
    <Section title="Patrones">
      <PatternList
        patterns={project.patterns}
        draft={draft}
        onDraft={onDraft}
        busy={busy}
        onChange={(change) =>
          save((cur) => ({ patterns: change(cur.patterns) }))
        }
        onUploading={onUploading}
      />
    </Section>
  )
}
