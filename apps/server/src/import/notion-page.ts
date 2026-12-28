// Reads a store's product page and fills what it can of a notion (CO-101): the
// category, and the measures and details that category records. Pure functions:
// no network here (see read-page.ts). Details match
// apps/web/src/features/notions/catalog.ts.
import type { NotionCategory, NotionFormat } from '../notions/model.ts'
import {
  readProduct,
  toNumber,
  valueOf,
  type ImportedProduct,
} from './product-page.ts'

export type ImportedNotion = ImportedProduct & {
  category: NotionCategory | null
  format: NotionFormat | null
  quantity: number | null
  length: number | null
  meters: number | null
  width: number | null
  details: Record<string, string>
}

// The word that comes first in the name decides; at the same place, the first
// here: «botones a presión» are hardware, «cinta elástica» is elastic.
const CATEGORY: [NotionCategory, RegExp][] = [
  [
    'thread',
    /(?:näh|stick|overlock)garn|\bhilos?\b|(?:elastic |sewing )?\bthread\b/i,
  ],
  [
    'zipper',
    /rei(?:ß|ss)verschl[uü]ss|\bzip(?:per)?s?\b|cremalleras?|\bcierres?\b(?! a presión)/i,
  ],
  [
    'elastic',
    /(?:cinta |banda )?elástic[oa]s?\b|gummi(?:band|litze)|\belastics?\b/i,
  ],
  ['boning', /\bballenas?\b|\bboning\b|(?:korsett|mieder|spiral)st[aä]b/i],
  [
    'support',
    /hombreras?|schulterpolster|shoulder pads?|\bbra cups?\b|\bcopas?\b/i,
  ],
  [
    'hardware',
    /deslizador(?:es)?|(?:bot(?:ón|ones)|broches?|cierres?) (?:a|de) presión|druckkn[oö]pf|\bsnaps?\b|ojal(?:illo|ete)s?|ojetes?|[oö]sen\b|eyelets?|hebillas?|schnalle|buckles?|remaches?|nieten|rivets?|mosquet[oó]n|karabiner|argollas?|corchetes?|regulador/i,
  ],
  ['button', /kn[oö]pf|\bbuttons?\b|\bbot(?:ón|ones)\b/i],
  [
    'label',
    /etiquetas?|etikett|\blabels?\b|parches?|aufnäher|\bpatch(?:es)?\b/i,
  ],
  [
    'trim',
    /schrägband|\bbies\b|\bbias\b|ripsband|satinband|webband|\bribbons?\b|\bcintas?\b|puntillas?|spitzenb|cord(?:ón|ones)\b|kordel|galón|borte/i,
  ],
]

// What each category calls its «Tipo», with the words of the form.
const TYPES: Partial<Record<NotionCategory, [string, RegExp][]>> = {
  button: [
    ['2 agujeros', /\b(?:2|dos|zwei)[- ]?(?:agujeros|loch|löcher|holes?)/i],
    ['4 agujeros', /\b(?:4|cuatro|vier)[- ]?(?:agujeros|loch|löcher|holes?)/i],
    ['con pie', /con pie|ösenkn|\bshank/i],
    ['forrado', /forrad|überzieh|\bcovered/i],
  ],
  zipper: [
    ['invisible', /invisible|nahtverdeckt|unsichtbar|concealed/i],
    [
      'separable',
      /(?<!no )(?<!nicht )(?:separable|teilbar|separating|open[- ]?end|divisible)/i,
    ],
    ['de jean', /\bjeans?\b|vaquer/i],
  ],
  hardware: [
    ['broche a presión', /presión|druckkn|\bsnap/i],
    ['ojalillo', /ojal|ojete|[oö]sen|eyelet/i],
    ['hebilla', /hebilla|schnalle|buckle/i],
    ['remache', /remache|nieten|rivet/i],
    ['mosquetón', /mosquet|karabiner/i],
    ['argolla', /argolla/i],
    ['corchete', /corchete/i],
    ['regulador', /regulador/i],
  ],
  thread: [
    ['para overlock', /overlock|serger/i],
    ['elástico', /elástic|elastic|elastisch/i],
    ['para jean', /\bjeans?\b/i],
    ['para bordar', /bordar|stickgarn|embroidery/i],
    ['algodón', /algodón|baumwoll|cotton/i],
    ['poliéster', /poliéster|polyester/i],
  ],
  trim: [
    ['bies', /\bbies\b|schrägband|\bbias\b/i],
    ['gros', /\bgros\b|ripsband|grosgrain/i],
    ['cinta de raso', /raso|satin/i],
    ['puntilla', /puntilla|spitze|\blace\b/i],
    ['cordón', /cordón|cordones|kordel|\bcord\b/i],
    ['galón', /galón/i],
    ['cinta de algodón', /algodón|baumwoll|cotton/i],
  ],
  support: [
    ['hombreras', /hombrera|schulterpolster|shoulder pad/i],
    ['copas', /copa|\bcup/i],
  ],
  label: [
    ['parche termoadhesivo', /termoadhesiv|aufbügel|iron[- ]?on/i],
    ['parche bordado', /parche bordado|gestickt|embroidered/i],
    ['de cuero', /cuero|leder|leather/i],
  ],
}

const MATERIALS: [string, RegExp][] = [
  ['madera', /madera|holz|\bwood/i],
  ['nácar', /nácar|perlmutt|mother of pearl/i],
  ['coco', /\bcoco\b|kokos|coconut/i],
  ['metal', /metal|latón|messing|brass/i],
  ['plástico', /plástico|kunststoff|plastic|resina|polyester|poliéster/i],
]

const word = (list: [string, RegExp][], texts: string[]) => {
  for (const text of texts)
    for (const [id, re] of list) if (re.test(text)) return id
  return ''
}

function categoryOf(texts: string[]): NotionCategory | null {
  for (const text of texts) {
    let best: { id: NotionCategory; at: number } | null = null
    for (const [id, re] of CATEGORY) {
      const at = re.exec(text)?.index
      if (at !== undefined && (!best || at < best.at)) best = { id, at }
    }
    if (best) return best.id
  }
  return null
}

const MM = { mm: 1, cm: 10, m: 1000 }
type Unit = keyof typeof MM
// A measure in mm: from its label («Ancho (mm): 15», «Länge: 60 cm») or from
// the name, where only the given units count.
function measure(
  map: Map<string, string>,
  label: string,
  titles: string[],
  units: Unit[],
): number | null {
  const re = new RegExp(`^(?:${label})(?:\\s*\\((mm|cm|m)\\))?$`, 'i')
  for (const [k, v] of map) {
    const unit = re.exec(k)?.[1]
    const m = /(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?\b/i.exec(v)
    const u = (m?.[2] ?? unit)?.toLowerCase() as Unit | undefined
    if (re.test(k) && m && u) return toNumber(m[1]) * MM[u]
  }
  for (const text of titles) {
    const m = new RegExp(
      `(\\d+(?:[.,]\\d+)?)\\s*(${units.join('|')})\\b`,
      'i',
    ).exec(text)
    if (m) return toNumber(m[1]) * MM[m[2].toLowerCase() as Unit]
  }
  return null
}

const WIDTH = 'ancho|breite|width|diámetro|durchmesser|diameter'
const LENGTH = 'largo|longitud|länge|length'
const round = (n: number) => Math.round(n * 100) / 100

function quantityOf(texts: string[]): number | null {
  for (const text of texts) {
    const m =
      /\b(\d{1,4})\s*(?:unidades|uds?\b|u\.|piezas|pzs?\b|st(?:ü|ue)ck|stk|pcs|pieces)/i.exec(
        text,
      ) ?? /\b(?:pack|set|juego|bolsa)\s*(?:de|of|x)\s*(\d{1,4})\b/i.exec(text)
    if (m) return Number(m[1])
  }
  return null
}

export function extractNotion(html: string, pageUrl: string): ImportedNotion {
  const { product, description, titles, map } = readProduct(html, pageUrl)
  const category = categoryOf([...titles, description])
  const empty: ImportedNotion = {
    ...product,
    category,
    format: null,
    quantity: null,
    length: null,
    meters: null,
    width: null,
    details: {},
  }
  if (!category) return empty

  const material = valueOf(map, /^material(?:es)?$/i)
  const details: Record<string, string> = {}
  const type = word(TYPES[category] ?? [], [...titles, description])
  if (type) details.type = type
  if (category === 'button') {
    const of = word(MATERIALS, [material, ...titles, description])
    if (of) details.material = of
  }

  const byMetre = titles.some((t) =>
    /por metros?|meterware|by the met(?:er|re)|endlos/i.test(t),
  )
  const width = () => measure(map, WIDTH, titles, ['mm'])
  const length = () => measure(map, LENGTH, titles, ['cm'])
  const metres = () => {
    const mm = measure(map, LENGTH, titles, ['m'])
    return mm === null ? null : round(mm / 1000)
  }
  const cm = (mm: number | null) => (mm === null ? null : round(mm / 10))
  const quantity = quantityOf([
    valueOf(map, /^(?:cantidad|inhalt|contenido|quantity|content)$/i),
    ...titles,
  ])

  switch (category) {
    case 'zipper':
      return byMetre
        ? { ...empty, format: 'continuous', meters: metres() }
        : {
            ...empty,
            format: 'finished',
            quantity,
            length: cm(length()),
            details,
          }
    case 'boning':
      return byMetre
        ? { ...empty, format: 'continuous', meters: metres(), width: width() }
        : {
            ...empty,
            format: 'pieces',
            quantity,
            length: cm(length()),
            width: width(),
          }
    case 'thread': {
      const spool = metres()
      if (spool) details.spoolMeters = String(spool)
      return { ...empty, format: 'one', details }
    }
    case 'elastic':
    case 'trim':
      return { ...empty, meters: metres(), width: width(), details }
    case 'button':
    case 'hardware':
      return { ...empty, quantity, width: width(), details }
    default:
      return { ...empty, quantity, details }
  }
}
