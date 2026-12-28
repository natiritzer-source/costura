// Reads a store's product page and fills what it can of a yarn (CO-55): what
// its form asks. Pure functions: no network here (see read-page.ts). Fiber ids
// and thickness match apps/web/src/features/yarns/catalog.ts.
import type { Wash } from '../yarns/model.ts'
import { careOf } from './fabric-page.ts'
import {
  readProduct,
  toNumber,
  valueOf,
  type ImportedProduct,
} from './product-page.ts'

export type ImportedYarn = ImportedProduct & {
  brand: string
  thickness: number | null
  composition: { fiber: string; percent: number }[]
  ballGrams: number | null
  needles: string
  hook: string
  gaugeStitches: number | null
  gaugeRows: number | null
  care: string
  wash: Wash | null
}

// The most particular first: «Merino Wool» is merino, not plain wool.
const FIBERS: [string, RegExp][] = [
  ['merino', /merino/i],
  ['alpaca', /alpa[ck]a/i],
  ['mohair', /mohair/i],
  ['cashmere', /[ck]as[ch]*mir|cashmere|cachemir/i],
  ['seda', /seide|silk|seda|soie/i],
  ['algodón', /baumwolle|cotton|algod[oó]n|coton/i],
  ['bambú', /bamb/i],
  ['viscosa', /vis[ck]os|rayon|rayón|modal|lyocell|tencel/i],
  ['acrílico', /acryl|acr[ií]li[ck]/i],
  ['nylon', /nylon|polyamid|poliamida/i],
  ['poliéster', /polyester|poli[eé]ster/i],
  ['elastano', /elast|lycra|spandex/i],
  ['lino', /leinen|linen|\blino\b/i],
  ['lana', /wolle|wool|\blana\b|laine/i],
]
const fiberOf = (text: string) => FIBERS.find(([, re]) => re.test(text))?.[0]

function compositionIn(text: string) {
  const parts = [
    ...text.matchAll(/(\d{1,3}(?:[.,]\d+)?)\s*%\s*([^\d%,;/+|]{3,40})/g),
  ]
    .map((m) => ({ fiber: fiberOf(m[2]) ?? '', percent: toNumber(m[1]) }))
    .filter((c) => c.fiber)
  // «100 % algodón, 30 % de descuento», or two yarns in a row: only up to 100.
  const out: { fiber: string; percent: number }[] = []
  let total = 0
  for (const c of parts) {
    if (total + c.percent > 100) break
    total += c.percent
    out.push(c)
  }
  return out
}

function compositionOf(label: string, lines: string[]) {
  const labelled = compositionIn(label)
  if (labelled.length) return labelled
  const at = lines.findIndex((l) => compositionIn(l).length)
  if (at < 0) return []
  // One fibre a line: «90% Merino» and then «10% Silk».
  let text = lines[at]
  for (const next of lines.slice(at + 1, at + 6)) {
    const more = compositionIn(`${text}, ${next}`)
    if (!/^\d{1,3}\s*%/.test(next)) break
    if (more.length === compositionIn(text).length) break
    text += `, ${next}`
  }
  return compositionIn(text)
}

// Craft Yarn Council names. The most particular first: «super bulky».
const THICKNESS: [number, RegExp][] = [
  [7, /\bjumbo\b/i],
  [6, /super[- ]?(?:bulky|chunky|gruesa)/i],
  [1, /super[- ]?fin[ea]|\bfingering\b|\bsock\b|\b4[- ]?ply\b/i],
  [0, /\blace\b/i],
  [3, /\bdk\b|double knit|\blight\b/i],
  [4, /\bworsted\b|\baran\b|\bmedium\b/i],
  [5, /\bbulky\b|\bchunky\b/i],
  [2, /\bsport\b|\bfin[ea]\b/i],
]
// In a name only the words that mean nothing else: «Merino Sport» is a brand
// name, not a thickness.
const IN_NAME = /\b(?:lace|fingering|dk|worsted|aran|bulky|chunky|jumbo)\b/i

function thicknessOf(label: string, name: string): number | null {
  const text = label || (IN_NAME.test(name) ? name : '')
  return THICKNESS.find(([, re]) => re.test(text))?.[0] ?? null
}

// «4–4.5 mm | US 6–7», «US 7 (4.5mm) - US 9 (5.5mm)» → «4,5–5,5».
function millimetres(value: string): string {
  const found = [
    ...value.matchAll(
      /(\d+(?:[.,]\d+)?)(?:\s*(?:mm)?\s*(?:[-–]|a|bis|to)\s*(\d+(?:[.,]\d+)?))?\s*mm\b/gi,
    ),
  ]
    .flatMap((m) => [m[1], m[2]])
    .filter(Boolean)
    .map(toNumber)
    .filter((n) => n >= 1 && n <= 30)
  if (!found.length) return ''
  const text = (n: number) => String(n).replace('.', ',')
  const [min, max] = [Math.min(...found), Math.max(...found)]
  return min === max ? text(min) : `${text(min)}–${text(max)}`
}

function gramsOf(texts: string[]): number | null {
  for (const text of texts) {
    const m = /(\d+(?:[.,]\d+)?)\s*(?:g|gr|gramos|gramm|grams)\b/i.exec(text)
    const n = m ? toNumber(m[1]) : 0
    if (n >= 5 && n <= 1000) return n
  }
  return null
}

const STITCHES = /(\d{1,2})\s*(?:stitches|sts|maschen|puntos|mallas)\b/i
const ROWS = /(\d{1,2})\s*(?:rows|reihen|vueltas|pasadas|hileras|filas)\b/i
// «18-22 stitches» is a range: not one number, so it is left empty.
const single = (re: RegExp, text: string) => {
  const m = re.exec(text)
  return m && !/\d\s*[-–]\s*$/.test(text.slice(0, m.index))
    ? Number(m[1])
    : null
}

function washOf(text: string): Wash | null {
  const hand = /handwäsche|hand ?wash|(?:lavar )?a mano/i.test(text)
  const machine =
    /maschinenwaschbar|maschinenwäsche|machine wash|lavarropas|lavadora|lavar a máquina/i.test(
      text,
    )
  return hand === machine ? null : hand ? 'hand' : 'machine'
}

const HOOK = /häkel|hook|ganchillo|crochet/i
const CARE = /pflege|care|cuidado|lavado|wash|wasch/i

export function extractYarn(html: string, pageUrl: string): ImportedYarn {
  const { product, brand, description, titles, lines, map } = readProduct(
    html,
    pageUrl,
  )
  const gauge = [
    valueOf(
      map,
      /^(?!.*(?:häkel|crochet)).*(?:tension|gauge|maschenprobe|muestra)/i,
      STITCHES,
    ),
    ...lines.filter((l) => /10\s*(?:x\s*10)?\s*cm|4\s*(?:"|in)/i.test(l)),
  ].find((l) => STITCHES.test(l))
  const careLabel = valueOf(map, CARE)
  return {
    ...product,
    brand:
      brand || valueOf(map, /^(?:brand|marca|marke|hersteller)$/i).slice(0, 60),
    thickness: thicknessOf(
      valueOf(map, /garnstärke|yarn weight|grosor|^weight$/i, /[a-z]{2}/i),
      product.name,
    ),
    composition: compositionOf(
      valueOf(
        map,
        /zusammensetzung|composici[oó]n|composition|blend|material|fib(?:er|re|ra)/i,
        /%/,
      ),
      lines,
    ),
    ballGrams: gramsOf([
      valueOf(
        map,
        /^(?:gewicht|net weight|weight|peso|peso neto|knäuelgewicht)$/i,
      ),
      ...titles,
      // «50 g ≈ 125 m», «276m/100g»: the weight next to the length.
      ...lines.filter((l) => /\d\s*g\b.*\d\s*m\b|\d\s*m\b.*\d\s*g\b/i.test(l)),
    ]),
    needles: millimetres(
      [...map].find(
        ([k, v]) =>
          /nadel|needle|aguja/i.test(k) && !HOOK.test(k) && /mm/i.test(v),
      )?.[1] ?? '',
    ),
    hook: millimetres(valueOf(map, HOOK, /\d\s*mm/i)),
    gaugeStitches: gauge ? single(STITCHES, gauge) : null,
    gaugeRows: gauge ? single(ROWS, gauge) : null,
    care: careOf(html, lines).slice(0, 300),
    wash: washOf(careLabel || `${description}\n${lines.join('\n')}`),
  }
}
