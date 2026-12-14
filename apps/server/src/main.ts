// Entry point: npm start (production) or npm run dev (with Vite in front).
import { createBackups } from './backups/backups.ts'
import { loadConfig } from './config.ts'
import { createServer } from './server.ts'

const config = loadConfig()
const backups = createBackups({
  dataDir: config.dataDir,
  dir: config.backupDir,
})
const server = createServer({
  webDir: config.webDir,
  dataDir: config.dataDir,
  backups,
})

server.listen(config.port, config.host, () => {
  console.log(`Costura server on http://${config.host}:${config.port}`)
  backups.start()
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)))
}
