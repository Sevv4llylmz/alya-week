import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// every build gets a version; the page compares it with version.txt on the server and reloads
// itself when a newer game was published (browsers otherwise keep showing the old page for a while)
const BUILD = String(Date.now())

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [
    react(),
    {
      name: 'version-file',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.txt', source: BUILD })
      },
    },
  ],
  server: { port: 5230 },
})
