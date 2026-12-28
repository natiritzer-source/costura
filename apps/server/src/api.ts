// JSON API. Routes are matched by method and path pattern; add new endpoints to `routes`.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createReadStream, readFileSync } from 'node:fs'
import {
  FILE_TYPES,
  IMAGE_TYPES,
  typeOf,
  type FileStore,
} from './files/store.ts'
import type { Backups } from './backups/backups.ts'
import type { Photo } from './shared/model.ts'
import type { NotionStore } from './notions/store.ts'
import type { PeopleStore } from './people/store.ts'
import { validatePersonInput } from './people/validate.ts'
import type { ProjectStore } from './projects/store.ts'
import type { ProjectInput } from './projects/model.ts'
import { validateProjectInput } from './projects/validate.ts'
import { validateNotionInput } from './notions/validate.ts'
import type { FabricStore } from './fabrics/store.ts'
import { validateFabricInput } from './fabrics/validate.ts'
import type { CollectionsStore } from './collections/store.ts'
import type { LooseStore } from './loose/store.ts'
import { validateLooseInput } from './loose/validate.ts'
import type { WishStore } from './wishes/store.ts'
import { validateWishInput } from './wishes/validate.ts'
import { validateCollectionInput } from './collections/validate.ts'
import type { TemplateStore } from './templates/store.ts'
import { validateTemplateInput } from './templates/validate.ts'
import type { FilamentStore } from './filaments/store.ts'
import { validateFilamentInput } from './filaments/validate.ts'
import type { YarnStore } from './yarns/store.ts'
import { validateYarnInput } from './yarns/validate.ts'
import { extractFabric } from './import/fabric-page.ts'
import { extractFilament } from './import/filament-page.ts'
import { extractNotion } from './import/notion-page.ts'
import { extractProject } from './import/project-page.ts'
import { extractYarn } from './import/yarn-page.ts'
import {
  REFUSED,
  ReadError,
  decodeHtml,
  type PageReader,
} from './import/read-page.ts'

const { version } = JSON.parse(
  readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
) as { version: string }

const MAX_JSON = 64 * 1024
const MAX_FILE = 5 * 1024 * 1024
const MAX_PDF = 50 * 1024 * 1024
const MAX_DROPPED = 200 * 1024 * 1024

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Reply = {
  status: number
  body?: unknown
  file?: { path: string; type: string }
  // Bytes sent as they are, e.g. a photo read from a store.
  bytes?: { data: Buffer; type: string }
  // Asks the browser to save the JSON body as a file with this name.
  download?: string
}
type Handler = (
  req: IncomingMessage,
  params: Record<string, string>,
) => Promise<Reply> | Reply
type Route = { pattern: string; methods: Partial<Record<string, Handler>> }

export function sendJson(
  res: ServerResponse,
  status: number,
  body?: unknown,
  download?: string,
) {
  res.writeHead(status, {
    ...(download
      ? { 'Content-Disposition': `attachment; filename="${download}"` }
      : {}),
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(body === undefined ? undefined : JSON.stringify(body))
}

async function readBody(req: IncomingMessage, max: number): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size <= max) chunks.push(chunk)
    // Too big: the rest is received and dropped, because stopping halfway cuts
    // the connection before the browser gets the message. Up to a point.
    else if (size > MAX_DROPPED) break
  }
  if (size > max) throw new HttpError(413, 'Los datos son demasiado grandes.')
  return Buffer.concat(chunks)
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
    throw new HttpError(415, 'Se esperaba JSON.')
  }
  const body = await readBody(req, MAX_JSON)
  try {
    return JSON.parse(body.toString('utf8'))
  } catch {
    throw new HttpError(400, 'Los datos no son JSON válido.')
  }
}

// Some shops send almost 3 MB of page (Hobbii).
const MAX_PAGE = 5 * 1024 * 1024

async function linkFrom(req: IncomingMessage): Promise<string> {
  const { url } = ((await readJson(req)) ?? {}) as { url?: unknown }
  if (typeof url !== 'string' || !url.trim())
    throw new HttpError(400, 'Pega el link de la tela.')
  return url.trim()
}

type StorePage = {
  name: string
  store: string
  price: number | null
  imageUrl: string
}
// Some shops answer robots with an empty page that only says their name
// (Mercado Libre): there is no product in it.
function isWall({ name, store, price, imageUrl }: StorePage): boolean {
  const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '')
  return price === null && !imageUrl && (!name || plain(name) === plain(store))
}

// A page that cannot be read answers with the reader's message.
async function reading<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read()
  } catch (error) {
    if (error instanceof ReadError)
      throw new HttpError(error.status, error.message)
    throw error
  }
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

async function validBody<T>(
  req: IncomingMessage,
  validate: (body: unknown) => Result<T>,
) {
  const result = validate(await readJson(req))
  if (!result.ok) throw new HttpError(400, result.error)
  return result.value
}

type Stocked = { location: string; tags: string[] }
// The files an item uses: its photos, those of its diary, and the pictures and
// documents of what a project has.
function fileIds(item: object): string[] {
  const {
    photos = [],
    patterns = [],
    fabrics = [],
    notions = [],
    others = [],
    models = [],
    filaments = [],
    journal = [],
  } = item as { photos?: Photo[] } & Partial<
    Pick<
      ProjectInput,
      | 'patterns'
      | 'fabrics'
      | 'notions'
      | 'others'
      | 'models'
      | 'filaments'
      | 'journal'
    >
  >
  return [
    ...[...photos, ...journal.flatMap((e) => e.photos)].flatMap((p) => [
      p.full,
      p.thumb,
      ...(p.original ? [p.original] : []),
    ]),
    ...[
      ...patterns,
      ...fabrics,
      ...notions,
      ...others,
      ...models,
      ...filaments,
    ].flatMap((r) => (r.cover ? [r.cover] : [])),
    ...[...patterns, ...models].flatMap((p) => p.files.map((f) => f.id)),
    // A wish's own picture (CO-93).
    ...('cover' in item && typeof item.cover === 'string' && item.cover
      ? [item.cover]
      : []),
  ]
}
// What a client sends for an item: everything but id and dates.
function withoutStored<
  T extends { id: string; createdAt: string; updatedAt: string },
>(item: T): Omit<T, 'id' | 'createdAt' | 'updatedAt'> {
  const input: Partial<T> = { ...item }
  delete input.id
  delete input.createdAt
  delete input.updatedAt
  return input as Omit<T, 'id' | 'createdAt' | 'updatedAt'>
}
const sorted = (values: string[]) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))

export function createApi({
  fabrics,
  notions,
  yarns,
  filaments,
  projects,
  people,
  templates,
  collections,
  loose,
  wishes,
  files,
  readPage,
  backups,
}: {
  fabrics: FabricStore
  notions: NotionStore
  yarns: YarnStore
  filaments: FilamentStore
  projects: ProjectStore
  people: PeopleStore
  templates: TemplateStore
  collections: CollectionsStore
  loose: LooseStore
  wishes: WishStore
  files: FileStore
  readPage: PageReader
  backups?: Backups
}) {
  const stocked = async (): Promise<Stocked[]> => [
    ...(await fabrics.list()),
    ...(await notions.list()),
    ...(await yarns.list()),
    ...(await filaments.list()),
  ]
  const withPhotos = async (): Promise<object[]> => [
    ...(await fabrics.list()),
    ...(await notions.list()),
    ...(await yarns.list()),
    ...(await filaments.list()),
    ...(await projects.list()),
    ...(await wishes.list()),
  ]

  // Deletes the files of `before` that nothing uses any more.
  async function cleanUp(before: object) {
    const used = new Set((await withPhotos()).flatMap(fileIds))
    await Promise.all(
      fileIds(before)
        .filter((id) => !used.has(id))
        .map((id) => files.remove(id)),
    )
  }

  // GET/POST on the list, GET/PUT/DELETE on one item. Changes clean up photos.
  type Hooks<T, I> = {
    // Extra checks that need other data; throw HttpError to refuse.
    check?: (input: I) => Promise<void>
    afterSave?: (item: T) => Promise<void>
    afterRemove?: (item: T) => Promise<void>
  }

  function collection<T extends { id: string }, I>(
    base: string,
    store: {
      list(): Promise<T[]>
      get(id: string): Promise<T | undefined>
      create(input: I): Promise<T>
      update(id: string, input: I): Promise<T | undefined>
      remove(id: string): Promise<boolean>
    },
    validate: (body: unknown) => Result<I>,
    missing: string,
    hooks: Hooks<T, I> = {},
  ): Route[] {
    const valid = async (req: IncomingMessage) => {
      const input = await validBody(req, validate)
      await hooks.check?.(input)
      return input
    }
    const notFound = (): Reply => ({ status: 404, body: { error: missing } })
    return [
      {
        pattern: base,
        methods: {
          GET: async () => ({ status: 200, body: await store.list() }),
          POST: async (req) => {
            const item = await store.create(await valid(req))
            await hooks.afterSave?.(item)
            return { status: 201, body: item }
          },
        },
      },
      {
        pattern: `${base}/:id`,
        methods: {
          GET: async (_req, { id }) => {
            const item = await store.get(id)
            return item ? { status: 200, body: item } : notFound()
          },
          PUT: async (req, { id }) => {
            const input = await valid(req)
            const before = await store.get(id)
            const item = await store.update(id, input)
            if (!item || !before) return notFound()
            await hooks.afterSave?.(item)
            await cleanUp(before)
            return { status: 200, body: item }
          },
          DELETE: async (_req, { id }) => {
            const before = await store.get(id)
            if (!before || !(await store.remove(id))) return notFound()
            await hooks.afterRemove?.(before)
            await cleanUp(before)
            return { status: 204 }
          },
        },
      },
    ]
  }

  // Fills a new item from a store's product page: «/api/import/fabric»…
  const fromStore = (
    key: string,
    extract: (html: string, pageUrl: string) => StorePage,
  ): Route => ({
    pattern: `/api/import/${key}`,
    methods: {
      POST: async (req) => {
        const url = await linkFrom(req)
        const page = await reading(() =>
          readPage(url, { accept: 'html', maxBytes: MAX_PAGE }),
        )
        const found = extract(decodeHtml(page), page.url)
        if (isWall(found)) throw new HttpError(422, REFUSED)
        return {
          status: 200,
          body: {
            site: new URL(page.url).hostname.replace(/^www\./, ''),
            [key]: found,
          },
        }
      },
    },
  })

  const routes: Route[] = [
    {
      pattern: '/api/health',
      methods: {
        GET: () => ({
          status: 200,
          body: { status: 'ok', version, time: new Date().toISOString() },
        }),
      },
    },
    ...collection(
      '/api/fabrics',
      fabrics,
      validateFabricInput,
      'Esta tela no existe.',
    ),
    ...collection(
      '/api/notions',
      notions,
      validateNotionInput,
      'Esta mercería no existe.',
    ),
    ...collection(
      '/api/yarns',
      yarns,
      validateYarnInput,
      'Esta lana no existe.',
    ),
    ...collection(
      '/api/filaments',
      filaments,
      validateFilamentInput,
      'Este filamento no existe.',
    ),
    ...collection(
      '/api/projects',
      projects,
      validateProjectInput,
      'Este proyecto no existe.',
      {
        async check(input) {
          const known = new Set((await people.list()).map((p) => p.id))
          if (input.madeFor.some((id) => !known.has(id)))
            throw new HttpError(400, 'Para quién: esa persona no existe.')
          if (
            input.collectionId &&
            !(await collections.get(input.collectionId))
          )
            throw new HttpError(400, 'Colección: esa colección no existe.')
        },
      },
    ),
    ...collection(
      '/api/collections',
      collections,
      validateCollectionInput,
      'Esta colección no existe.',
      {
        // Its projects stay, without a collection.
        async afterRemove(removed) {
          for (const project of await projects.list()) {
            if (project.collectionId !== removed.id) continue
            await projects.update(project.id, {
              ...withoutStored(project),
              collectionId: null,
            })
          }
        },
      },
    ),
    ...collection(
      '/api/loose',
      loose,
      validateLooseInput,
      'Esta tarea o compra no existe.',
    ),
    ...collection(
      '/api/wishes',
      wishes,
      validateWishInput,
      'Este deseo no existe.',
    ),
    ...collection(
      '/api/task-templates',
      templates,
      validateTemplateInput,
      'Estas tareas preestablecidas no existen.',
    ),
    ...collection(
      '/api/people',
      people,
      validatePersonInput,
      'Esta persona no existe.',
      {
        // Only one person is «yo».
        async afterSave(person) {
          if (!person.isMe) return
          for (const other of await people.list()) {
            if (other.isMe && other.id !== person.id)
              await people.update(other.id, {
                name: other.name,
                kind: other.kind,
                notes: other.notes,
                size: other.size,
                sizeTable: other.sizeTable,
                takes: other.takes,
                isMe: false,
              })
          }
        },
        // Nobody is left in «para quién» who no longer exists.
        async afterRemove(person) {
          for (const project of await projects.list()) {
            if (!project.madeFor.includes(person.id)) continue
            const input: Partial<typeof project> = { ...project }
            delete input.id
            delete input.createdAt
            delete input.updatedAt
            await projects.update(project.id, {
              ...(input as ProjectInput),
              madeFor: project.madeFor.filter((p) => p !== person.id),
            })
          }
        },
      },
    ),
    {
      // Everything except photos, as one file: a backup the user keeps.
      pattern: '/api/export',
      methods: {
        GET: async () => {
          const exportedAt = new Date()
          return {
            status: 200,
            download: `costura-${exportedAt.toISOString().slice(0, 10)}.json`,
            body: {
              app: 'costura',
              version: 1,
              exportedAt: exportedAt.toISOString(),
              fabrics: await fabrics.list(),
              notions: await notions.list(),
              yarns: await yarns.list(),
              filaments: await filaments.list(),
              projects: await projects.list(),
              people: await people.list(),
              taskTemplates: await templates.list(),
              collections: await collections.list(),
              loose: await loose.list(),
              wishes: await wishes.list(),
            },
          }
        },
      },
    },
    ...(backups
      ? [
          {
            pattern: '/api/backups',
            methods: {
              GET: async () => ({ status: 200, body: await backups.status() }),
              POST: async () => {
                await backups.run()
                return { status: 200, body: await backups.status() }
              },
            },
          },
        ]
      : []),
    {
      pattern: '/api/meta',
      methods: {
        GET: async () => {
          const items = await stocked()
          return {
            status: 200,
            body: {
              locations: sorted(items.map((i) => i.location)),
              tags: sorted(items.flatMap((i) => i.tags)),
            },
          }
        },
      },
    },
    fromStore('fabric', extractFabric),
    fromStore('filament', extractFilament),
    fromStore('yarn', extractYarn),
    fromStore('notion', extractNotion),
    {
      // Fills a project from its own page (CO-88): title, picture, description.
      pattern: '/api/import/project',
      methods: {
        POST: async (req) => {
          const url = await linkFrom(req)
          const page = await reading(async () => {
            try {
              return await readPage(url, { accept: 'html', maxBytes: MAX_PAGE })
            } catch (error) {
              // MakerWorld, Printables, Thingiverse… refuse to be read.
              if (error instanceof ReadError && error.message === REFUSED)
                throw new ReadError('Esta página no deja que Costura la lea.')
              throw error
            }
          })
          return {
            status: 200,
            body: {
              site: new URL(page.url).hostname.replace(/^www\./, ''),
              page: extractProject(decodeHtml(page), page.url),
            },
          }
        },
      },
    },
    {
      // The address of the picture a page shows when it is shared, or ''.
      pattern: '/api/import/cover',
      methods: {
        POST: async (req) => {
          const url = await linkFrom(req)
          try {
            const page = await readPage(url, {
              accept: 'html',
              maxBytes: MAX_PAGE,
            })
            const imageUrl = extractFabric(decodeHtml(page), page.url).imageUrl
            return { status: 200, body: { imageUrl } }
          } catch (error) {
            if (!(error instanceof ReadError)) throw error
            // Failures that may pass are told apart, to try again another day.
            if (error.status >= 500)
              throw new HttpError(error.status, error.message)
            return { status: 200, body: { imageUrl: '' } }
          }
        },
      },
    },
    {
      // The store's photo, for the browser to resize and upload like any other.
      pattern: '/api/import/image',
      methods: {
        POST: async (req) => {
          const url = await linkFrom(req)
          const page = await reading(() =>
            readPage(url, { accept: 'image', maxBytes: MAX_FILE }),
          )
          if (!IMAGE_TYPES[page.type])
            throw new HttpError(415, 'La foto no es JPG, PNG ni WebP.')
          return { status: 200, bytes: { data: page.body, type: page.type } }
        },
      },
    },
    {
      pattern: '/api/files',
      methods: {
        POST: async (req) => {
          const type = (req.headers['content-type'] ?? '')
            .split(';')[0]
            .trim()
            .toLowerCase()
          if (!FILE_TYPES[type])
            throw new HttpError(
              415,
              'Solo fotos JPG, PNG o WebP, un PDF, o un modelo STL o 3MF.',
            )
          const isPdf = type === 'application/pdf'
          const isModel = type.startsWith('model/')
          const data = await readBody(
            req,
            isPdf || isModel ? MAX_PDF : MAX_FILE,
          )
          if (!data.length) throw new HttpError(400, 'El archivo está vacío.')
          // A 3MF is a zip file.
          if (type === 'model/3mf' && data.subarray(0, 2).toString() !== 'PK')
            throw new HttpError(415, 'El archivo no es un 3MF.')
          // Some PDFs have a few bytes before their mark.
          if (isPdf && !data.subarray(0, 1024).includes('%PDF-'))
            throw new HttpError(415, 'El archivo no es un PDF.')
          return { status: 201, body: { id: await files.save(data, type) } }
        },
      },
    },
    {
      pattern: '/api/files/:id',
      methods: {
        GET: (_req, { id }) => {
          const file = files.open(id)
          return file
            ? { status: 200, file: { path: file, type: typeOf(id) } }
            : { status: 404, body: { error: 'No encontrado.' } }
        },
      },
    },
  ]

  function match(
    pattern: string,
    pathname: string,
  ): Record<string, string> | null {
    const want = pattern.split('/')
    const got = pathname.split('/')
    if (want.length !== got.length) return null
    const params: Record<string, string> = {}
    for (let i = 0; i < want.length; i++) {
      if (want[i].startsWith(':')) {
        if (!got[i]) return null
        params[want[i].slice(1)] = got[i]
      } else if (want[i] !== got[i]) return null
    }
    return params
  }

  return async function handleApi(
    req: IncomingMessage,
    res: ServerResponse,
    pathname: string,
  ) {
    for (const route of routes) {
      const params = match(route.pattern, pathname)
      if (!params) continue
      const handler = route.methods[req.method ?? 'GET']
      if (!handler) {
        res.setHeader('Allow', Object.keys(route.methods).join(', '))
        return sendJson(res, 405, { error: 'Método no permitido.' })
      }
      try {
        const reply = await handler(req, params)
        if (reply.bytes) {
          res.writeHead(200, {
            'Content-Type': reply.bytes.type,
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
          })
          return res.end(reply.bytes.data)
        }
        if (reply.file) {
          const stream = createReadStream(reply.file.path)
          // Deleted or unreadable since it was found: answer 404 or cut the reply, never crash.
          stream.on('error', () =>
            res.headersSent
              ? res.destroy()
              : sendJson(res, 404, { error: 'No encontrado.' }),
          )
          stream.once('open', () => {
            res.writeHead(200, {
              'Content-Type': reply.file!.type,
              'Cache-Control': 'public, max-age=31536000, immutable',
              'X-Content-Type-Options': 'nosniff',
            })
            stream.pipe(res)
          })
          return
        }
        return sendJson(res, reply.status, reply.body, reply.download)
      } catch (error) {
        if (error instanceof HttpError)
          return sendJson(res, error.status, { error: error.message })
        throw error
      }
    }
    return sendJson(res, 404, { error: 'No encontrado.' })
  }
}
