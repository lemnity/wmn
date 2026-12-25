import type { MetadataRoute } from 'next'

// Цвета — токены v2: --color-canvas (фон заставки) и --color-hero (как themeColor в layout).
// Иконки генерирует scripts/icons.mjs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Скоро встреча',
    short_name: 'Скоро встреча',
    description: 'Роддома Челябинской области, экскурсии, мероприятия и ваша неделя беременности',
    lang: 'ru',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F0F0F2',
    theme_color: '#7D4DB5',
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
