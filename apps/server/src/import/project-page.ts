// What a project's page says about itself (CO-88): its name, its picture and
// its description. Pattern shops usually say it as a product (JSON-LD), other
// pages with og: tags. Nothing else is guessed: no AI.
import {
  clean,
  decodeEntities,
  imageOf,
  jsonLdProduct,
  metaContent,
} from './fabric-page.ts'

export type ImportedProject = {
  title: string
  description: string
  imageUrl: string
}

// Text of an HTML piece, keeping its paragraphs as lines.
function paragraphs(html: string): string {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

export function extractProject(html: string, pageUrl: string): ImportedProject {
  const product = jsonLdProduct(html)
  const h1 = clean(
    /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]?.replace(/<[^>]+>/g, ' '),
  )
  const title =
    clean(product?.name) ||
    metaContent(html, 'og:title') ||
    h1 ||
    clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1])
  const description =
    (typeof product?.description === 'string'
      ? paragraphs(product.description)
      : '') ||
    metaContent(html, 'og:description') ||
    metaContent(html, 'description')
  return {
    title: title.slice(0, 120),
    description: description.slice(0, 5000),
    imageUrl: imageOf(product, html, pageUrl),
  }
}
