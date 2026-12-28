// Reads a store's product page and fills what it can of a fabric. Pure functions:
// no network here (see read-page.ts). Sources, most reliable first: JSON-LD Product,
// og:/product: meta tags, itemprop, then the page's «Label: value» data (tables,
// definition lists, lines) in Spanish, German or English. Fiber and type ids match
// apps/web/src/features/fabrics/ (catalog.ts and fabricTypes.ts).

export type Imported = {
  name: string
  color: string
  store: string
  storeUrl: string
  price: number | null
  imageUrl: string
  type: string
  composition: { fiber: string; percent: number }[]
  widthCm: number | null
  weight: 'light' | 'medium' | 'heavy' | null
  gsm: number | null
  care: string
}

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  euro: '€',
  deg: '°',
  sup2: '²',
  auml: 'ä',
  ouml: 'ö',
  uuml: 'ü',
  szlig: 'ß',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ntilde: 'ñ',
}
export function decodeEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi,
    (match, code: string) => {
      if (code[0] === '#') {
        const n =
          code[1].toLowerCase() === 'x'
            ? parseInt(code.slice(2), 16)
            : Number(code.slice(1))
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match
      }
      return NAMED[code.toLowerCase()] ?? NAMED[code] ?? match
    },
  )
}

export const clean = (s: unknown) =>
  typeof s === 'string' ? decodeEntities(s).replace(/\s+/g, ' ').trim() : ''

// Words, case-insensitive and whole: a word inside another word does not count.
const hasWord = (text: string, word: string) =>
  new RegExp(
    `(^|[^\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`,
    'iu',
  ).test(text)

const FIBERS: [string, string[]][] = [
  ['seda', ['seide', 'silk', 'seda', 'soie', 'seta']],
  [
    'algodón',
    ['baumwolle', 'cotton', 'algodón', 'algodon', 'coton', 'cotone', 'bw'],
  ],
  ['lino', ['leinen', 'linen', 'lino', 'lin']],
  ['viscosa', ['viskose', 'viscose', 'viscosa', 'rayon', 'rayón', 'modal']],
  ['poliéster', ['polyester', 'poliéster', 'poliester', 'pes']],
  ['lana', ['wolle', 'schurwolle', 'wool', 'lana', 'laine', 'merino']],
  [
    'elastano',
    ['elasthan', 'elastan', 'elastane', 'elastano', 'spandex', 'lycra', 'ea'],
  ],
  ['nylon', ['nylon', 'polyamid', 'polyamide', 'poliamida', 'pa']],
]
const fiberOf = (word: string) =>
  FIBERS.find(([, words]) => words.includes(word.toLowerCase()))?.[0]

// The most particular first: «satén de algodón» before «satén».
export const TYPES: [string, string[]][] = [
  ['entretela', ['einlage', 'vlieseline', 'entretela', 'interfacing']],
  ['forro', ['futter', 'futterstoff', 'forro', 'lining']],
  ['guata', ['guata', 'volumenvlies', 'batting', 'wadding']],
  ['fieltro', ['filz', 'fieltro', 'paño lenci']],
  ['friselina', ['friselina', 'tnt']],
  [
    'lentejuelas',
    ['pailletten', 'lentejuelas', 'sequin', 'sequins', 'paillettes'],
  ],
  ['guipur', ['guipur', 'guipure']],
  ['encaje', ['spitze', 'encaje', 'lace', 'blonda']],
  ['plumeti', ['plumetí', 'plumeti', 'swiss dot']],
  ['broderie', ['lochstickerei', 'broderie', 'eyelet']],
  ['organza', ['organza']],
  ['organdi', ['organdí', 'organdi', 'organdy']],
  ['georgette', ['georgette']],
  ['voile', ['voile']],
  ['tul', ['tüll', 'tull', 'tulle', 'tul']],
  ['doble-gasa', ['double gauze', 'doble gasa', 'musselin', 'muslin']],
  ['gasa', ['mousseline', 'chiffon', 'chifon', 'chifón', 'gasa']],
  ['charmeuse', ['charmeuse']],
  [
    'saten-algodon',
    ['baumwollsatin', 'cotton sateen', 'sateen', 'satén de algodón'],
  ],
  ['saten', ['satin', 'satén', 'saten', 'raso']],
  ['shantung', ['shantung', 'dupion', 'dupioni']],
  ['mikado', ['mikado']],
  ['tafeta', ['taft', 'taffeta', 'tafetán', 'tafeta']],
  ['brocado', ['brokat', 'brocade', 'brocado']],
  ['lame', ['lamé']],
  ['piel-sintetica', ['kunstfell', 'webpelz', 'faux fur', 'piel sintética']],
  ['corderito', ['sherpa', 'teddy', 'corderito', 'borreguito']],
  ['terciopelo', ['samt', 'velvet', 'terciopelo']],
  ['plush', ['nicki', 'velour', 'plush']],
  ['peluche', ['minky', 'plüsch', 'peluche', 'coralina']],
  ['pana', ['cord', 'cordstoff', 'corduroy', 'pana', 'corderoy', 'cotelé']],
  ['toalla', ['frottee', 'frottier', 'terry cloth', 'toalla']],
  ['franela', ['flanell', 'flannel', 'franela', 'viyela']],
  ['tartan', ['tartan', 'tartán', 'schottenkaro', 'escocesa']],
  ['neoprene', ['neopren', 'neoprene', 'neopreno', 'scuba']],
  ['punto-roma', ['romanit', 'ponte', 'punto roma']],
  ['interlock', ['interlock']],
  ['french-terry', ['french terry', 'sommersweat', 'rústico']],
  ['frisa', ['sweat', 'sweatshirt', 'sweatstoff', 'frisa', 'felpa']],
  ['morley', ['bündchen', 'ribbing', 'rib knit', 'rib', 'morley', 'canalé']],
  ['punto-sueter', ['strickstoff', 'sweater knit']],
  ['jersey', ['jersey', 'punto', 'knit']],
  ['nido-de-abeja', ['waffelpiqué', 'waffelpique', 'waffle', 'nido de abeja']],
  ['matelasse', ['steppstoff', 'quilted', 'matelassé', 'acolchada']],
  ['seersucker', ['seersucker', 'sirsaca']],
  ['chambray', ['chambray', 'cambray']],
  ['denim', ['denim', 'jeans', 'jean']],
  ['vichy', ['vichy', 'gingham', 'guinga', 'cuadrillé']],
  ['gabardina', ['gabardine', 'gabardina']],
  ['sarga', ['köper', 'twill', 'sarga']],
  ['batista', ['batist', 'batiste', 'batista', 'lawn']],
  ['popelina', ['popeline', 'popelin', 'popelina', 'poplin']],
  ['tricolina', ['tricolina']],
  ['oxford', ['oxford']],
  [
    'cuerina',
    ['kunstleder', 'faux leather', 'cuerina', 'ecocuero', 'polipiel'],
  ],
  ['softshell', ['softshell']],
  ['ripstop', ['ripstop']],
  ['hule', ['wachstuch', 'oilcloth', 'hule']],
  ['jacquard', ['jacquard']],
  ['lona', ['canvas', 'segeltuch', 'lona']],
  ['loneta', ['loneta']],
  ['polar', ['fleece', 'polar']],
  ['boucle', ['bouclé', 'boucle']],
  ['tweed', ['tweed']],
  ['loden', ['loden']],
  [
    'lana-hervida',
    ['walk', 'walkloden', 'boiled wool', 'lana hervida', 'lana cocida'],
  ],
  ['lana', ['wollstoff', 'paño']],
  ['crepe', ['krepp', 'crêpe', 'crepe', 'crepé', 'crepe de chine']],
  ['lyocell', ['lyocell', 'tencel']],
  ['cupro', ['cupro', 'bemberg']],
  ['lino', ['leinen', 'linen', 'lino']],
  ['viscosa', ['viskose', 'viscose', 'rayon', 'rayón', 'viscosa']],
]

const COLORS: [string, string[]][] = [
  ['Azul marino', ['navy', 'marine', 'dunkelblau', 'marineblau']],
  ['Naranja', ['orange', 'naranja']],
  ['Rojo', ['rot', 'red', 'rouge']],
  ['Azul', ['blau', 'blue', 'bleu']],
  ['Verde', ['grün', 'green', 'vert']],
  ['Amarillo', ['gelb', 'yellow', 'jaune']],
  ['Negro', ['schwarz', 'black', 'noir']],
  ['Blanco', ['weiß', 'weiss', 'white', 'blanc']],
  ['Gris', ['grau', 'grey', 'gray', 'gris']],
  ['Marrón', ['braun', 'brown', 'marron']],
  ['Rosa', ['rosa', 'pink', 'rose']],
  ['Violeta', ['lila', 'violett', 'purple', 'violet']],
  ['Beige', ['beige']],
  ['Crudo', ['natur', 'natural', 'creme', 'cream', 'ecru', 'écru']],
  ['Dorado', ['gold']],
  ['Plateado', ['silber', 'silver']],
  ['Turquesa', ['türkis', 'turquoise']],
  ['Bordó', ['bordeaux', 'burgundy', 'weinrot']],
  ['Caqui', ['khaki']],
  ['Oliva', ['oliv', 'olive']],
  ['Multicolor', ['bunt', 'multicolor', 'multicolour', 'mehrfarbig']],
]

const LABELS = {
  color: ['farbe', 'color', 'colour', 'couleur', 'farbton'],
  composition: [
    'zusammensetzung',
    'materialzusammensetzung',
    'composición',
    'composicion',
    'composition',
    'fibra',
    'fibras',
  ],
  material: ['material', 'materiale', 'stoff'],
  type: ['stoffart', 'tipo de tela', 'tipo', 'fabric type', 'stofftyp'],
  width: [
    'stoffbreite',
    'breite',
    'ancho',
    'ancho de tela',
    'width',
    'fabric width',
  ],
  weight: [
    'gewicht',
    'peso',
    'weight',
    'gramaje',
    'grammatur',
    'flächengewicht',
  ],
}

export function metaContent(html: string, key: string): string {
  const k = key.replace(/[.*+?^${}()|[\]\\:]/g, '\\$&')
  const re = new RegExp(
    `<meta[^>]+(?:property|name|itemprop)=["']${k}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name|itemprop)=["']${k}["']`,
    'i',
  )
  const m = re.exec(html)
  return clean(m?.[1] ?? m?.[2] ?? '')
}

export type Json = Record<string, unknown>
export function jsonLdProduct(html: string): Json | null {
  for (const m of html.matchAll(
    /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const data = JSON.parse(m[1]) as unknown
      const items = [data]
        .flat()
        .flatMap((d) => ((d as Json)?.['@graph'] as unknown[]) ?? [d])
      const product = items.find((d) =>
        /Product/i.test([(d as Json)?.['@type']].flat().join(' ')),
      )
      if (product) return product as Json
    } catch {
      // A broken JSON-LD block is ignored; other sources still work.
    }
  }
  return null
}

// The page as lines of text; table and list cells become «Label: value».
export function textLines(html: string, extra: string): string[] {
  const body = (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(
      /<(script|style|noscript|svg|template|nav|footer|header|form|select)\b[\s\S]*?<\/\1>/gi,
      ' ',
    )
    .replace(/<\/(th|dt)>\s*/gi, ': ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(
      /<\/?(p|div|section|article|main|aside|h[1-6]|ul|ol|li|tr|table|tbody|dl|dd|blockquote)\b[^>]*>/gi,
      '\n',
    )
    .replace(/<\/?[a-z!][^>]*>/gi, ' ')
  const lines = decodeEntities(`${extra}\n${body}`)
    .split('\n')
    .flatMap((l) => l.split(/(?<=\.)\s+(?=[\p{Lu}])/u))
    .map((l) =>
      l
        .replace(/[ \t\u00a0]+/g, ' ')
        .replace(/\s+:\s*/, ': ')
        .trim(),
    )
    .filter(Boolean)
  // «Zusammensetzung:» on one line and «100% Seide» on the next.
  return lines.flatMap((l, i) =>
    /:$/.test(l) && lines[i + 1] && !/:/.test(lines[i + 1])
      ? [`${l} ${lines[i + 1]}`]
      : /:$/.test(lines[i - 1] ?? '')
        ? []
        : [l],
  )
}

export function labelled(lines: string[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const line of lines) {
    const m = /^([^:]{2,30}):[\s:]*(.+)$/.exec(line)
    if (!m) continue
    const label = m[1].trim().toLowerCase()
    if (!map.has(label)) map.set(label, m[2].trim())
  }
  return map
}
export const find = (map: Map<string, string>, labels: string[]) => {
  for (const l of labels) if (map.has(l)) return map.get(l)!
  return ''
}

// «32.8», «32,80», «1.234,50», «1,234.50» → number.
export function parseAmount(raw: unknown): number | null {
  if (typeof raw === 'number')
    return Number.isFinite(raw) && raw >= 0 ? raw : null
  const m = /\d[\d.,\s]*/.exec(String(raw ?? ''))
  if (!m) return null
  let s = m[0].replace(/\s/g, '').replace(/[.,]$/, '')
  const dot = s.lastIndexOf('.')
  const comma = s.lastIndexOf(',')
  if (dot >= 0 && comma >= 0)
    s =
      dot > comma ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.')
  else if (comma >= 0)
    s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export function priceOf(product: Json | null, html: string): number | null {
  const offers = [product?.offers].flat()[0] as Json | undefined
  for (const raw of [
    offers?.price,
    offers?.lowPrice,
    metaContent(html, 'product:price:amount'),
    metaContent(html, 'og:price:amount'),
    metaContent(html, 'price'),
  ]) {
    const n = raw === '' || raw === undefined ? null : parseAmount(raw)
    if (n !== null) return n
  }
  return null
}

export function imageOf(
  product: Json | null,
  html: string,
  base: string,
): string {
  const first = [product?.image].flat()[0] as string | Json | undefined
  const raw =
    (typeof first === 'string' ? first : (first?.url as string)) ||
    metaContent(html, 'og:image') ||
    metaContent(html, 'twitter:image')
  try {
    const url = new URL(clean(raw), base)
    return raw && /^https?:$/.test(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export function storeOf(html: string, pageUrl: string): string {
  const site = metaContent(html, 'og:site_name')
  if (site) return site
  const labels = new URL(pageUrl).hostname.split('.').filter((l) => l !== 'www')
  labels.pop()
  if (
    labels.length > 1 &&
    ['co', 'com', 'org', 'net', 'gob', 'ac'].includes(labels.at(-1)!)
  )
    labels.pop()
  const name = labels.at(-1) ?? ''
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function widthOf(value: string, lines: string[]): number | null {
  const candidates = [
    value,
    ...lines.filter((l) => /ancho|breite|width/i.test(l)),
  ]
  for (const text of candidates) {
    const m = /(\d+(?:[.,]\d+)?)\s*(cm|m)\b/i.exec(text)
    if (!m) continue
    const n = Number(m[1].replace(',', '.'))
    const cm = m[2].toLowerCase() === 'm' ? Math.round(n * 100) : n
    if (cm >= 20 && cm <= 400) return cm
  }
  return null
}

function gsmOf(value: string, lines: string[]): number | null {
  for (const text of [value, ...lines]) {
    const m =
      /(\d{2,4})\s*(?:g\/m²|g\/m2|gr\/m2|gr\/m²|g\/qm|gsm|g\s*\/\s*m²)/i.exec(
        text,
      )
    if (m) return Number(m[1])
  }
  return null
}

const weightFromGsm = (g: number) =>
  g < 150 ? 'light' : g <= 250 ? 'medium' : 'heavy'

function compositionOf(map: Map<string, string>, lines: string[]) {
  const parse = (text: string) =>
    [...text.matchAll(/(\d{1,3}(?:[.,]\d+)?)\s*%\s*([\p{L}-]+)/gu)].map(
      (m) => ({
        fiber: fiberOf(m[2]) ?? m[2],
        percent: Number(m[1].replace(',', '.')),
      }),
    )
  for (const text of [
    find(map, LABELS.composition),
    find(map, LABELS.material),
  ]) {
    const found = parse(text)
    if (found.length) return found
  }
  for (const line of lines) {
    const found = parse(line)
    if (found.some((c) => FIBERS.some(([id]) => id === c.fiber))) return found
  }
  // «Material: Seide» with no percent: one known fiber is the whole fabric.
  const only = fiberOf(find(map, LABELS.material).trim())
  return only ? [{ fiber: only, percent: 100 }] : []
}

function typeOf(texts: string[]): string {
  for (const text of texts)
    for (const [id, words] of TYPES)
      if (words.some((w) => hasWord(text, w))) return id
  return ''
}

export function colorOf(value: string): string {
  if (!value) return ''
  for (const [label, words] of COLORS)
    if (words.some((w) => hasWord(value, w))) return label
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function careOf(html: string, lines: string[]): string {
  const titles = [...html.matchAll(/\stitle=["']([^"']+)["']/gi)].map((m) =>
    clean(m[1]),
  )
  const text = [...titles, ...lines].join('\n')
  const out: string[] = []
  const add = (s: string) => !out.includes(s) && out.push(s)
  if (/nicht\s+waschen|do not wash|no lavar/i.test(text)) add('No lavar.')
  else if (/handwäsche|hand ?wash|lavar a mano/i.test(text))
    add('Lavar a mano.')
  else {
    const m = /(?:wasch\w*|lavar|wash\w*)[^\d\n]{0,20}(\d{2})\s*[°º]/i.exec(
      text,
    )
    if (m) add(`Lavar a ${m[1]} °C.`)
  }
  if (/nicht\s+bleichen|do not bleach|no usar lejía|no blanquear/i.test(text))
    add('No usar lejía.')
  if (/nicht\s+bügeln|do not iron|no planchar/i.test(text)) add('No planchar.')
  else {
    const m = /(?:bügeln|planchar|iron\w*)[^\d\n]{0,20}(\d{2,3})\s*°/i.exec(
      text,
    )
    if (m) {
      const t = Number(m[1])
      add(
        `Planchar a temperatura ${t <= 110 ? 'baja' : t <= 150 ? 'media' : 'alta'} (hasta ${t} °C).`,
      )
    }
  }
  if (
    /nicht\s+(?:im\s+)?(?:wäsche)?trockner|nicht trocknergeeignet|do not tumble dry|no usar secadora/i.test(
      text,
    )
  )
    add('No usar secadora.')
  if (/nicht\s+chemisch|do not dry ?clean/i.test(text))
    add('No limpiar en seco.')
  else if (
    /perchlorethylen|chemische reinigung|dry ?clean|limpieza en seco/i.test(
      text,
    )
  )
    add('Se puede limpiar en seco.')
  return out.join(' ')
}

export function extractFabric(html: string, pageUrl: string): Imported {
  const product = jsonLdProduct(html)
  const description =
    clean(product?.description) || metaContent(html, 'og:description')
  const lines = textLines(
    html,
    clean(product?.description).replace(/<[^>]+>/g, ' '),
  )
  const map = labelled(lines)
  const h1 = clean(
    /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]?.replace(/<[^>]+>/g, ' '),
  )
  const title = clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1])
  const name =
    clean(product?.name) || metaContent(html, 'og:title') || h1 || title
  const weightValue = find(map, LABELS.weight)
  const gsm = gsmOf(weightValue, lines)
  const roughGrams = /(\d{2,4})\s*g\b/i.exec(weightValue)
  const weight =
    gsm !== null
      ? weightFromGsm(gsm)
      : roughGrams
        ? weightFromGsm(Number(roughGrams[1]) - (/</.test(weightValue) ? 1 : 0))
        : null
  return {
    name: name.slice(0, 120),
    color: colorOf(find(map, LABELS.color)),
    store: storeOf(html, pageUrl),
    storeUrl: pageUrl,
    price: priceOf(product, html),
    imageUrl: imageOf(product, html, pageUrl),
    type: typeOf([find(map, LABELS.type), name, description]),
    composition: compositionOf(map, lines),
    widthCm: widthOf(find(map, LABELS.width), lines),
    weight,
    gsm,
    care: careOf(html, lines),
  }
}
