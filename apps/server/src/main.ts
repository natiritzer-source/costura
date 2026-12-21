// Entry point: npm start (production) or npm run dev (with Vite in front).
import { createBackups } from './backups/backups.ts'
import { loadConfig } from './config.ts'
import { dropRoot, ownerFromEnv } from './drop-root.ts'
import { createServer } from './server.ts'

const config = loadConfig()

// Only in Docker, where the container starts as root (see drop-root.ts).
try {
  const owner = dropRoot([config.dataDir, config.backupDir], ownerFromEnv())
  if (owner) console.log(`Running as ${owner.uid}:${owner.gid}`)
} catch (error) {
  console.error(`Could not switch to PUID/PGID: ${String(error)}`)
  process.exit(1)
}

const backups = createBackups({
  dataDir: config.dataDir,
  dir: config.backupDir,
})
const server = createServer({
  webDir: config.webDir,
  dataDir: config.dataDir,
  backups,
  password: config.password,
})

server.listen(config.port, config.host, () => {
  console.log(`Costura server on http://${config.host}:${config.port}`)
  console.log(`Data: ${config.dataDir} · Copies: ${config.backupDir}`)
  console.log(config.password ? 'Login: on (APP_PASSWORD)' : 'Login: off')
  backups.start()
})

// Docker stops the container with SIGTERM.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 3000).unref()
  })
}
