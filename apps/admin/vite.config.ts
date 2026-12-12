import { paraglideVitePlugin } from '@inlang/paraglide-js'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import { iconsSpritesheet } from 'vite-plugin-icons-spritesheet'

import { paraglideOptions } from './paraglide.config.ts'
import { readServerEnv } from './src/lib/env.server.ts'

const serveForNavigations =
  (path: string): Connect.NextHandleFunction =>
  (request, _, next) => {
    if (request.headers.accept?.includes('text/html') === true) {
      request.url = path
      request.originalUrl = path
    }

    next()
  }

const singlePageFallback = (): Plugin => ({
  name: 'admin-single-page-fallback',
  configureServer: server => {
    server.middlewares.use(serveForNavigations('/'))
  },
  configurePreviewServer: server => {
    server.middlewares.use(serveForNavigations('/index.html'))
  },
})

export default defineConfig(({ mode }) => {
  const values = loadEnv(mode, import.meta.dirname, '')
  const env = readServerEnv(values)

  return {
    plugins: [
      singlePageFallback(),
      paraglideVitePlugin(paraglideOptions),
      tailwindcss(),
      iconsSpritesheet({
        withTypes: true,
        inputDir: 'icons',
        outputDir: 'src/assets/icons',
        typesOutputFile: 'src/types/icons.ts',
        formatter: 'oxfmt',
      }),
      tanstackStart({
        spa: {
          enabled: true,
          prerender: { outputPath: '/index.html' },
        },
      }),
      react({ compiler: { target: '19' } }),
    ],
    environments: {
      client: { build: { outDir: 'dist/client' } },
      ssr: { build: { outDir: 'node_modules/.cache/admin-shell' } },
    },
    server: {
      host: true,
      port: env.PORT,
    },
    resolve: {
      tsconfigPaths: true,
    },
  }
})
