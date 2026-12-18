import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      manifest: false,
      injectRegister: false,
      registerType: 'prompt',
      injectManifest: {
        manifestTransforms: [async entries => ({
          manifest: await Promise.all(entries.map(async entry => ({
            ...entry,
            integrity: 'sha256-' + createHash('sha256').update(await readFile(resolve('dist', entry.url))).digest('base64'),
          }))),
          warnings: [],
        })],
        globPatterns: ['index.html', 'assets/**/*.{js,css}', 'favicon.svg', 'icons/*.png', 'manifest.webmanifest'],
      },
    }),
  ],
  base: '/fluentia-app/',
})
