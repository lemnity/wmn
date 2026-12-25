import type { MetadataRoute } from 'next'

// Цвета — токены v3: --color-canvas (фон заставки) и --color-hero (бежевая шапка, как themeColor в layout).
// Иконки генерирует scripts/icons.mjs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Мама рядом — Челябинск и область',
    short_name: 'Мама рядом',
    description: 'Роддома Челябинской области, экскурсии, мероприятия и ваша неделя беременности',
    lang: 'ru',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FAF5EF',
    theme_color: '#F3E2D3',
    categories: ['health', 'medical', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      {
        name: 'Срочно: 103, 112, мой роддом',
        short_name: 'Срочно',
        url: '/srochno',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      { name: 'Красные флаги', short_name: 'Красные флаги', url: '/flagi' },
    ],
  }
}
