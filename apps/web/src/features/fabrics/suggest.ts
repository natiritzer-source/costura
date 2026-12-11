// Suggestions for a fabric from its type and composition, using the catalog.
// The weave decides how easy it is; the main fiber decides care and shrinkage.
import { findFiber, findType, normalize } from './catalog.ts'
import type { Ease, Fabric } from './types.ts'

export type Suggestions = {
  ease: { value: Ease; reason: string } | null
  care: string | null
  shrinkage: string | null
  ideas: string[]
}

const LEVELS: Ease[] = ['easy', 'medium', 'hard']

export function suggest({
  type,
  composition,
}: Pick<Fabric, 'type' | 'composition'>): Suggestions {
  const known = findType(type)
  const main = [...composition].sort((a, b) => b.percent - a.percent)[0]
  const fiber = main ? findFiber(main.fiber) : undefined

  const stretch = composition.some(
    (c) => normalize(c.fiber) === 'elastano' && c.percent >= 3,
  )
  // Elastane does not take heat well, whatever the main fiber says.
  const care =
    fiber?.care && stretch
      ? fiber.care.replace(/ · plancha [^·]*$/, '') +
        ' · plancha baja y sin secadora (tiene elastano)'
      : (fiber?.care ?? null)

  let ease: Suggestions['ease'] = null
  if (known) {
    const level = Math.min(
      LEVELS.indexOf(known.ease) + (stretch ? 1 : 0),
      LEVELS.length - 1,
    )
    ease = {
      value: LEVELS[level],
      reason: stretch
        ? `${known.reason} Además tiene elastano: se estira más.`
        : known.reason,
    }
  }

  return {
    ease,
    care,
    shrinkage: fiber?.shrinkage ?? null,
    ideas: known?.ideas ?? [],
  }
}

export const EASE_LABELS: Record<Ease, string> = {
  easy: 'Fácil',
  medium: 'Media',
  hard: 'Difícil',
}
