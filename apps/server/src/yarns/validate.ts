// Checks a yarn sent by the browser.
import {
  common,
  composition,
  fail,
  number,
  oneOf,
  text,
  validator,
} from '../shared/validate.ts'
import { WASHES, type YarnInput } from './model.ts'

function whole(value: unknown, field: string, max: number) {
  const n = number(value, field, 0, max, false)
  return n === null || Number.isInteger(n)
    ? n
    : fail(`${field}: tiene que ser un número entero.`)
}

export const validateYarnInput = validator<YarnInput>((b) => {
  const shared = common(b)
  const brand = text(b.brand, 'Marca', 60)
  if (!shared.name && !brand && !shared.color)
    fail('Escribe el nombre, la marca o el color.')
  return {
    ...shared,
    brand,
    colorNumber: text(b.colorNumber, 'Número de color', 40),
    dyeLot: text(b.dyeLot, 'Lote', 40),
    thickness: whole(b.thickness, 'Grosor', 7),
    composition: composition(b.composition),
    ballGrams: number(b.ballGrams, 'Gramos por ovillo', 0, 5000, true),
    ballMeters: number(b.ballMeters, 'Metros por ovillo', 0, 20_000, true),
    balls: whole(b.balls, 'Ovillos enteros', 1000),
    looseGrams: number(b.looseGrams, 'Gramos del empezado', 0, 5000, false),
    needles: text(b.needles, 'Agujas', 20),
    hook: text(b.hook, 'Ganchillo', 20),
    gaugeStitches: number(b.gaugeStitches, 'Puntos', 0, 100, true),
    gaugeRows: number(b.gaugeRows, 'Vueltas', 0, 150, true),
    myStitches: number(b.myStitches, 'Tus puntos', 0, 100, true),
    myRows: number(b.myRows, 'Tus vueltas', 0, 150, true),
    myNeedles: text(b.myNeedles, 'Tus agujas', 20),
    care: text(b.care, 'Cuidado', 300),
    wash: oneOf(b.wash, WASHES, 'Lavado'),
  }
}, 'la lana')
