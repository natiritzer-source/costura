// Every measurement, grouped, with how to take it. Keys match MEASURE_KEYS.
import type { Kind, MeasureKey } from './types.ts'

export type Measure = { key: MeasureKey; label: string; guide: string }
export type MeasureGroup = { label: string; measures: Measure[] }

export const MEASURE_GROUPS: MeasureGroup[] = [
  {
    label: 'General',
    measures: [
      {
        key: 'height',
        label: 'Altura',
        guide:
          'Descalza, de espaldas a la pared, desde el suelo hasta la coronilla.',
      },
    ],
  },
  {
    label: 'Torso',
    measures: [
      {
        key: 'neck',
        label: 'Contorno de cuello',
        guide:
          'Alrededor de la base del cuello, donde apoya el cuello de una camisa.',
      },
      {
        key: 'highBust',
        label: 'Busto alto',
        guide:
          'Por debajo de las axilas, por encima del busto, con la cinta subiendo un poco atrás.',
      },
      {
        key: 'bust',
        label: 'Busto',
        guide:
          'Por la parte más saliente del busto, con la cinta paralela al suelo y sin apretar.',
      },
      {
        key: 'underBust',
        label: 'Bajo busto',
        guide: 'Justo debajo del busto, donde va la banda del corpiño.',
      },
      {
        key: 'waist',
        label: 'Cintura',
        guide:
          'En la parte más angosta del torso. Atar un elástico ayuda a encontrarla.',
      },
      {
        key: 'highHip',
        label: 'Cadera alta',
        guide:
          'Unos 10 cm por debajo de la cintura, a la altura de los huesos de la cadera.',
      },
      {
        key: 'hip',
        label: 'Cadera',
        guide:
          'Por la parte más ancha de la cola, con los pies juntos y la cinta paralela al suelo.',
      },
      {
        key: 'shoulderWidth',
        label: 'Ancho de hombros',
        guide: 'Por la espalda, de la punta de un hombro a la punta del otro.',
      },
      {
        key: 'shoulderLength',
        label: 'Largo de hombro',
        guide: 'Desde la base del cuello hasta la punta del hombro.',
      },
      {
        key: 'backWidth',
        label: 'Ancho de espalda',
        guide:
          'Por la espalda, de pliegue a pliegue de las axilas, unos 10 cm debajo del cuello.',
      },
      {
        key: 'chestWidth',
        label: 'Ancho de pecho',
        guide:
          'Por delante, de pliegue a pliegue de las axilas, por encima del busto.',
      },
      {
        key: 'frontLength',
        label: 'Talle delantero',
        guide:
          'Desde la base del cuello en el hombro, pasando por el busto, hasta la cintura.',
      },
      {
        key: 'backLength',
        label: 'Talle espalda',
        guide: 'Desde el hueso que sobresale en la nuca hasta la cintura.',
      },
      {
        key: 'bustSpan',
        label: 'Separación de busto',
        guide: 'Distancia entre las dos puntas del busto.',
      },
      {
        key: 'bustHeight',
        label: 'Altura de busto',
        guide:
          'Desde la base del cuello en el hombro hasta la punta del busto.',
      },
    ],
  },
  {
    label: 'Brazos',
    measures: [
      {
        key: 'armLength',
        label: 'Largo de brazo',
        guide:
          'Con el brazo un poco doblado, desde la punta del hombro, por el codo, hasta la muñeca.',
      },
      {
        key: 'bicep',
        label: 'Contorno de brazo',
        guide: 'Por la parte más ancha del brazo, entre el hombro y el codo.',
      },
      {
        key: 'wrist',
        label: 'Contorno de muñeca',
        guide: 'Alrededor de la muñeca, por el hueso.',
      },
    ],
  },
  {
    label: 'Piernas',
    measures: [
      {
        key: 'rise',
        label: 'Tiro',
        guide:
          'Sentada en una silla dura: de la cintura al asiento, por el costado.',
      },
      {
        key: 'outseam',
        label: 'Largo de pierna',
        guide: 'Por el costado, desde la cintura hasta el suelo, descalza.',
      },
      {
        key: 'inseam',
        label: 'Entrepierna',
        guide:
          'Por dentro de la pierna, desde la entrepierna hasta el suelo, descalza.',
      },
      {
        key: 'thigh',
        label: 'Contorno de muslo',
        guide: 'Por la parte más ancha del muslo, cerca de la entrepierna.',
      },
      {
        key: 'knee',
        label: 'Contorno de rodilla',
        guide: 'Alrededor de la rodilla, con la pierna estirada.',
      },
      {
        key: 'ankle',
        label: 'Contorno de tobillo',
        guide: 'Alrededor del tobillo, por el hueso.',
      },
    ],
  },
]

// For a cat or a dog (CO-84): what a coat, a harness or a cone needs.
export const PET_GROUPS: MeasureGroup[] = [
  {
    label: 'Cuerpo',
    measures: [
      {
        key: 'petNeck',
        label: 'Contorno de cuello',
        guide: 'Donde va el collar, dejando pasar dos dedos.',
      },
      {
        key: 'petChest',
        label: 'Contorno de pecho',
        guide: 'Por la parte más ancha, justo detrás de las patas delanteras.',
      },
      {
        key: 'petBelly',
        label: 'Contorno de panza',
        guide: 'Por delante de las patas traseras, sin apretar.',
      },
      {
        key: 'petBack',
        label: 'Largo de lomo',
        guide:
          'De pie, desde donde va el collar hasta el nacimiento de la cola.',
      },
      {
        key: 'petNeckToChest',
        label: 'Cuello a pecho',
        guide:
          'Por debajo, desde el collar hasta la línea del contorno de pecho.',
      },
    ],
  },
  {
    label: 'Patas',
    measures: [
      {
        key: 'petLegLength',
        label: 'Largo de pata delantera',
        guide: 'Desde la axila hasta el suelo.',
      },
      {
        key: 'petLegGap',
        label: 'Separación de patas delanteras',
        guide: 'Por el pecho, de una pata delantera a la otra.',
      },
    ],
  },
]

export const groupsFor = (kind: Kind) =>
  kind === 'person' ? MEASURE_GROUPS : PET_GROUPS

export const KIND_LABELS: Record<Kind, string> = {
  person: 'Persona',
  cat: 'Gato',
  dog: 'Perro',
}

export const MEASURE_LABELS = Object.fromEntries(
  [...MEASURE_GROUPS, ...PET_GROUPS].flatMap((g) =>
    g.measures.map((m) => [m.key, m.label]),
  ),
) as Record<MeasureKey, string>
