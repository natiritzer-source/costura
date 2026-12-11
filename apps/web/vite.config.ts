import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

const serverPort = process.env.PORT ?? '4300'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  cacheDir: '../../node_modules/.vite/web',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../../dist/apps/web', emptyOutDir: true },
  server: {
    port: 4210,
    strictPort: true,
    // In development Vite serves the app and forwards /api to the Node server.
    proxy: { '/api': `http://127.0.0.1:${serverPort}` },
  },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
