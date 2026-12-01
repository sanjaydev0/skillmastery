/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { COURSE_OUTLINE } from './src/data/curriculum/outline.ts'
import { buildAgentFiles, buildJsonLd } from './src/services/agentFiles.ts'

const ORIGIN = 'https://skillmastery-jay.vercel.app'

/**
 * Publishes the bundled course in formats an outside agent can read without
 * running JavaScript: robots, sitemap, `llms.txt` and a full outline, plus a
 * JSON-LD graph injected into the shell. Generated from `COURSE_OUTLINE`, so a
 * renamed week cannot leave a stale file behind.
 */
function agentFilesPlugin(): Plugin {
  return {
    name: 'skillmastery-agent-files',
    transformIndexHtml(html) {
      const jsonLd = JSON.stringify(buildJsonLd(COURSE_OUTLINE, ORIGIN)).replace(/</g, '\\u003c')
      const head = [
        '    <link rel="alternate" type="text/markdown" href="./llms-full.md" />',
        `    <script type="application/ld+json">${jsonLd}</script>`,
        '  </head>',
      ].join('\n')
      return html.replace('  </head>', head)
    },
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10)
      for (const file of buildAgentFiles(COURSE_OUTLINE, { origin: ORIGIN, today })) {
        this.emitFile({ type: 'asset', fileName: file.path, source: file.content })
      }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const today = new Date().toISOString().slice(0, 10)
        const path = (request.url ?? '/').split('?')[0]?.replace(/^\//, '') ?? ''
        const file = buildAgentFiles(COURSE_OUTLINE, { origin: ORIGIN, today }).find(
          (entry) => entry.path === path,
        )
        if (!file) return next()
        response.setHeader('Content-Type', file.type)
        response.end(file.content)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // A relative base makes the same build work at a host root (Vercel, Cloudflare
  // Pages) and under a repository subpath (GitHub Pages). The router is hash-based,
  // so no server-side route fallback is required for normal navigation.
  const base = process.env['VITE_BASE'] ?? (mode === 'production' ? './' : '/')

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      agentFilesPlugin(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png'],
        manifest: {
          name: 'SkillMastery — Learning Programme',
          short_name: 'SkillMastery',
          description: 'Offline-first control centre for a 24-week Dart, Flutter and UI/UX course, with honest estimates, proof-based mastery and spaced recall.',
          theme_color: '#000000',
          background_color: '#000000',
          display: 'standalone',
          orientation: 'any',
          lang: 'en',
          dir: 'ltr',
          categories: ['education', 'productivity'],
          start_url: './',
          scope: './',
          prefer_related_applications: false,
          shortcuts: [
            {
              name: 'Review',
              short_name: 'Review',
              description: 'Review due concepts and cards',
              url: './#/practice',
              icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Course',
              short_name: 'Course',
              description: 'Open the self-paced course',
              url: './#/plan',
              icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
          // Cloud sync is optional. Keep it out of the first install; the
          // browser caches the chunk after the first sign-in.
          globIgnores: ['**/firebase-*.js'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'firebase'
            }
            return undefined
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  }
})
