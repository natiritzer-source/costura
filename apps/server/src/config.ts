// Server settings come from the environment so the same code runs on this
// machine and on a separate server. See .env.example.
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const workspaceRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..',
)

export type Config = {
  host: string
  port: number
  webDir: string
  dataDir: string
  backupDir: string
  password: string | undefined
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const port = Number(env.PORT ?? 4300)
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(
      `PORT must be a number between 0 and 65535, got "${env.PORT}"`,
    )
  }
  const dataDir = path.resolve(env.DATA_DIR ?? path.join(workspaceRoot, 'data'))
  return {
    // 127.0.0.1 keeps the platform private to this machine. Use 0.0.0.0 on a separate server.
    host: env.HOST ?? '127.0.0.1',
    port,
    webDir: path.resolve(
      env.WEB_DIR ?? path.join(workspaceRoot, 'dist/apps/web'),
    ),
    // Your fabrics and other data. Outside git: the repository is public.
    dataDir,
    // Outside the repository, so losing that folder does not lose the copies.
    // With its own DATA_DIR (tests, another server) they go next to it.
    backupDir: path.resolve(
      env.BACKUP_DIR ??
        (env.DATA_DIR
          ? `${dataDir}-copias`
          : path.join(homedir(), 'Costura-copias')),
    ),
    // One password for the whole app. Empty or missing: no login (CO-96).
    password: env.APP_PASSWORD || undefined,
  }
}
