import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative Pfade: läuft unter jeder Adresse, auch in einem GitHub-Pages-Unterordner.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['fonts/*', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,webmanifest,txt}'], cleanupOutdatedCaches: true },
      manifest: {
        id: './', name: 'Wurzel: Arabisch und Türkisch', short_name: 'Wurzel', lang: 'de', start_url: './', scope: './', display: 'standalone',
        description: 'Tägliche Lerneinheit für Koranarabisch und türkische Schriftsprache',
        background_color: '#eef3f4', theme_color: '#eef3f4',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
