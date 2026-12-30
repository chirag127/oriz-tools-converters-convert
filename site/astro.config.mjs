import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import tailwind from '@tailwindcss/vite'
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro'

// https://astro.build
export default defineConfig({
  site: 'https://oriz.in',
  base: '/apps/convert/',
  trailingSlash: 'always',
  output: 'static',
  integrations: [
    react(),
    sitemap(),
    AstroPWA({
      registerType: 'autoUpdate',
      scope: '/apps/convert/',
      injectRegister: 'auto',
      // generateSW globPatterns already includes the manifest and icons.
      includeManifest: false,
      includeManifestIcons: false,
      includeAssets: ['.well-known/assetlinks.json', 'THIRD_PARTY_NOTICES.txt'],
      manifest: {
        name: 'oriz Convert',
        short_name: 'Convert',
        id: '/apps/convert/',
        start_url: '/apps/convert/',
        scope: '/apps/convert/',
        display: 'standalone',
        orientation: 'any',
        lang: 'en',
        dir: 'ltr',
        description: 'Transmute data between CSV, JSON, YAML, XML. Convert units, number bases, and color formats. 100% client-side.',
        categories: ['tools'],
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          { src: '/apps/convert/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/apps/convert/icons/icon-256.png', sizes: '256x256', type: 'image/png', purpose: 'any' },
          { src: '/apps/convert/icons/icon-384.png', sizes: '384x384', type: 'image/png', purpose: 'any' },
          { src: '/apps/convert/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/apps/convert/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/apps/convert/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
        screenshots: [
          { src: '/apps/convert/screenshots/desktop.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'oriz Convert — desktop' },
          { src: '/apps/convert/screenshots/mobile.png', sizes: '390x844', type: 'image/png', label: 'oriz Convert — mobile' },
        ],
      },
      generateSW: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,woff,woff2}'],
        navigateFallback: '/apps/convert/',
        navigateFallbackAllowlist: [/^\/apps\/convert\/(?:\?.*)?$/],
        navigateFallbackDenylist: [/^\/apps\/convert\/(?:api|\.well-known)(?:[/?]|$)/],
      },
      devOptions: { enabled: false },
    }),
  ],
  vite: {
    plugins: [tailwind()],
  },
})
