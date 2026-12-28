import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Самодостаточная сборка для Docker (.next/standalone/server.js), см. Dockerfile и docs/deploy.md.
  output: 'standalone',
  // Демо-копия для GitHub Pages живёт под /wmn и собирается в отдельную папку (scripts/pages-demo.mjs).
  basePath: process.env.NEXT_BASE_PATH || undefined,
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Вход переехал с /vhod на /login (решение заказчика 28.12.2026): старые ссылки из писем и закладок ведём туда же.
  async redirects() {
    return [
      { source: '/vhod', destination: '/login', permanent: true },
      { source: '/vhod/:path*', destination: '/login/:path*', permanent: true },
    ]
  },
  async headers() {
    return [
      {
        // Service worker всегда проверяется на обновление, иначе офлайн-копии «Срочно» устаревают.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
