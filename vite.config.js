import { addContentDescriptor } from './scripts/content-build.mjs'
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
        manifestTransforms: [addContentDescriptor],
        globPatterns: ['index.html', 'assets/**/*.{js,css}', 'favicon.svg', 'icons/*.png', 'manifest.webmanifest'],
      },
    }),
  ],
  base: '/fluentia-app/',
})
