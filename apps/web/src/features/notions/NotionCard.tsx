import ItemCard from '../../components/ItemCard.tsx'
import { CATEGORY_ICON, categoryLabel } from './catalog.ts'
import { amountBadge, amountText, notionTitle } from './format.ts'
import type { Notion } from './types.ts'

export default function NotionCard({
  notion,
  view,
}: {
  notion: Notion
  view: 'list' | 'grid'
}) {
  const title = notionTitle(notion)
  const kind = [categoryLabel(notion.category), notion.details.type]
    .filter(Boolean)
    .join(' ')
  return (
    <ItemCard
      to={`/merceria/${notion.id}`}
      title={title}
      lines={[
        notion.name ? [kind, notion.color].filter(Boolean).join(' · ') : '',
        amountText(notion),
        notion.location ? `En: ${notion.location}` : '',
      ]}
      badge={amountBadge(notion)}
      photo={notion.photos[0]}
      icon={CATEGORY_ICON}
      view={view}
    />
  )
}
