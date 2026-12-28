/* Service worker «Мама рядом».
 *
 * Главная задача — чтобы «Срочно» (/srochno) и «Красные флаги» (/flagi) открывались без интернета
 * (docs/rules.md, раздел 1). Написан вручную без библиотек: см. docs/deploy.md, раздел «PWA».
 *
 * Стратегии:
 * - /srochno — сначала кэш, в фоне обновление: в экстренной ситуации не ждём плохую сеть;
 * - остальные страницы — сначала сеть (с таймаутом), при неудаче копия из кэша,
 *   а если её нет — /srochno или встроенная страница с 103/112;
 * - /_next/static/* — сначала кэш (имена файлов содержат хэш и не меняются);
 * - /admin, /api, RSC-запросы и всё чужое — не трогаем.
 *
 * Push (Web Push, VAPID): показать уведомление и по нажатию открыть или сфокусировать нужную
 * страницу. Тексты приходят с сервера и не содержат слов «беременность» и «роды» (rules.md 2.6).
 *
 * Режим разработки (`/sw.js?mode=push`): только push, без кэша и перехвата запросов — иначе
 * мешал бы горячей перезагрузке (см. ServiceWorkerRegister).
 *
 * Обновление: при изменении версии старые кэши удаляются; страницы перезапрашиваются при каждом
 * визите онлайн, поэтому после деплоя офлайн-копия обновляется сама.
 */

const VERSION = 'v6'
const PUSH_ONLY = new URL(self.location.href).searchParams.get('mode') === 'push'
const PAGES = `wmn-pages-${VERSION}`
const ASSETS = `wmn-assets-${VERSION}`
const CORE_PAGES = ['/srochno', '/flagi']
const FALLBACK_PAGE = '/srochno'
const STATIC_FILES = [
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-192.png',
  '/apple-touch-icon.png',
]
const NETWORK_TIMEOUT_MS = 4000
const MAX_ASSETS = 400
const WARM_INTERVAL_MS = 30 * 60 * 1000

// Ответы Next могут нести Vary (например, по клиентским подсказкам браузера). Запросы SW и страницы
// отличаются заголовками, и без ignoreVary кэш «не находит» уже сохранённые файлы — офлайн-страница
// открывалась бы без стилей. Ключ кэша — только URL.
const MATCH = { ignoreVary: true, ignoreSearch: false }

let lastWarm = 0

/** Собирает адреса статических ресурсов страницы (JS, CSS, шрифты) прямо из HTML. */
function extractAssets(html) {
  const found = new Set()
  const re = /\/_next\/static\/[^"'\s)\\<>]+/g
  let m
  while ((m = re.exec(html))) found.add(m[0])
  return [...found]
}

async function cacheAssets(urls) {
  const cache = await caches.open(ASSETS)
  await Promise.allSettled(
    urls.map(async (url) => {
      if (await cache.match(url, MATCH)) return
      const res = await fetch(url, { credentials: 'same-origin' })
      if (res.ok) await cache.put(url, res)
    }),
  )
}

/** Кладёт HTML страницы в кэш и докачивает её ресурсы. */
async function storePage(path, response) {
  const isHtml = (response.headers.get('content-type') || '').includes('text/html')
  if (!response.ok || !isHtml) return
  const html = await response.clone().text()
  const cache = await caches.open(PAGES)
  await cache.put(path, response)
  await cacheAssets(extractAssets(html))
}

async function fetchAndStore(path) {
  const res = await fetch(path, { cache: 'no-store', credentials: 'same-origin' })
  await storePage(path, res.clone())
  return res
}

/** Предкэш ключевых страниц. Не падает, если какой-то страницы пока нет (404) или нет сети. */
async function warm() {
  lastWarm = Date.now()
  await Promise.allSettled([...CORE_PAGES.map((p) => fetchAndStore(p)), cacheAssets(STATIC_FILES)])
  await trimAssets()
}

async function trimAssets() {
  const cache = await caches.open(ASSETS)
  const keys = await cache.keys()
  if (keys.length <= MAX_ASSETS) return
  // Ресурсы ключевых страниц не удаляем: иначе офлайн-копия «Срочно» потеряет стили и скрипты.
  const pages = await caches.open(PAGES)
  const keep = new Set(STATIC_FILES.map((p) => new URL(p, self.location.origin).href))
  for (const req of await pages.keys()) {
    const res = await pages.match(req, MATCH)
    if (res)
      extractAssets(await res.text()).forEach((p) =>
        keep.add(new URL(p, self.location.origin).href),
      )
  }
  const extra = keys.filter((req) => !keep.has(req.url))
  await Promise.all(extra.slice(0, keys.length - MAX_ASSETS).map((req) => cache.delete(req)))
}

/** Последний рубеж: страница без JS и CSS, если в кэше нет даже /srochno. */
function emergencyResponse() {
  const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Срочно</title>
<style>body{font:17px/1.5 system-ui,sans-serif;margin:0;padding:24px 16px;background:#F0F0F2;color:#1C1B22}
a{display:block;margin:12px 0;padding:16px;border-radius:999px;text-align:center;font-weight:600;text-decoration:none}
.p{background:#AE3F33;color:#fff}.s{border:2px solid #AE3F33;color:#AE3F33;background:#FFFFFF}</style></head>
<body><h1>Срочно</h1><p>Нет интернета. Звонок работает и без него.</p>
<a class="p" href="tel:103">Скорая — 103</a><a class="s" href="tel:112">Единый номер — 112</a></body></html>`
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}

async function offlinePage(path) {
  const cache = await caches.open(PAGES)
  return (
    (await cache.match(path, MATCH)) ||
    (await cache.match(FALLBACK_PAGE, MATCH)) ||
    emergencyResponse()
  )
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(
      (v) => {
        clearTimeout(timer)
        resolve(v)
      },
      (e) => {
        clearTimeout(timer)
        reject(e)
      },
    )
  })
}

async function handleNavigation(event, path) {
  const isCore = CORE_PAGES.includes(path)

  if (path === FALLBACK_PAGE) {
    const cached = await (await caches.open(PAGES)).match(path, MATCH)
    const update = fetchAndStore(path)
    if (cached) {
      event.waitUntil(update.catch(() => undefined))
      return cached
    }
    return update.catch(() => emergencyResponse())
  }

  const network = fetch(event.request)
  if (isCore)
    event.waitUntil(network.then((res) => storePage(path, res.clone())).catch(() => undefined))
  try {
    // Таймаут только если есть чем ответить: иначе лучше дождаться медленной сети.
    const hasCopy = Boolean(await (await caches.open(PAGES)).match(path, MATCH))
    return await (hasCopy ? withTimeout(network, NETWORK_TIMEOUT_MS) : network)
  } catch {
    return offlinePage(path)
  }
}

async function handleAsset(request) {
  const cache = await caches.open(ASSETS)
  const cached = await cache.match(request, MATCH)
  if (cached) return cached
  const res = await fetch(request)
  if (res.ok) await cache.put(request, res.clone())
  return res
}

async function handleStaticFile(event) {
  const cache = await caches.open(ASSETS)
  const cached = await cache.match(event.request, MATCH)
  const update = fetch(event.request).then(async (res) => {
    if (res.ok) await cache.put(event.request, res.clone())
    return res
  })
  if (cached) {
    event.waitUntil(update.catch(() => undefined))
    return cached
  }
  return update
}

self.addEventListener('install', (event) => {
  event.waitUntil(PUSH_ONLY ? self.skipWaiting() : warm().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // В режиме push-only офлайн-кэш не нужен: удаляем все свои кэши, чтобы dev не отдавал старое.
      const keep = PUSH_ONLY ? new Set() : new Set([PAGES, ASSETS])
      for (const key of await caches.keys()) {
        if (key.startsWith('wmn-') && !keep.has(key)) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  // Клиент сообщает о загрузке приложения: освежаем офлайн-копии, но не чаще раза в 30 минут.
  if (PUSH_ONLY) return
  if (event.data && event.data.type === 'WARM' && Date.now() - lastWarm > WARM_INTERVAL_MS) {
    event.waitUntil(warm())
  }
})

self.addEventListener('fetch', (event) => {
  if (PUSH_ONLY) return
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const path = url.pathname
  if (path.startsWith('/admin') || path.startsWith('/api') || path.startsWith('/_next/image'))
    return
  if (path.startsWith('/_next/webpack-hmr') || path === '/sw.js') return
  // RSC-запросы клиентской навигации не кэшируем: без сети Next.js сам перейдёт полной загрузкой
  // страницы, и её отдаст обработчик навигации ниже.
  if (request.headers.get('RSC') === '1' || url.searchParams.has('_rsc')) return

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(event, path))
    return
  }
  if (path.startsWith('/_next/static/')) {
    event.respondWith(handleAsset(request))
    return
  }
  if (STATIC_FILES.includes(path)) {
    event.respondWith(handleStaticFile(event))
  }
})

// ——— Push ———

const PUSH_DEFAULTS = { title: 'Мама рядом', body: 'Откройте приложение', url: '/' }

/** Только свои адреса: из push нельзя увести на чужой сайт. */
function safeUrl(url) {
  try {
    const target = new URL(url || '/', self.location.origin)
    return target.origin === self.location.origin ? target.href : self.location.origin + '/'
  } catch {
    return self.location.origin + '/'
  }
}

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  const title = typeof data.title === 'string' && data.title ? data.title : PUSH_DEFAULTS.title
  const options = {
    body: typeof data.body === 'string' && data.body ? data.body : PUSH_DEFAULTS.body,
    icon: '/icons/icon-192.png',
    badge: '/icons/maskable-192.png',
    lang: 'ru',
    data: { url: safeUrl(data.url || PUSH_DEFAULTS.url) },
  }
  if (typeof data.tag === 'string' && data.tag) {
    options.tag = data.tag
    options.renotify = false
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = safeUrl(event.notification.data && event.notification.data.url)
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const target = new URL(url)
      // Уже открыта нужная страница — просто показываем её.
      for (const client of windows) {
        const u = new URL(client.url)
        if (u.pathname === target.pathname && 'focus' in client) return client.focus()
      }
      // Открыто приложение на другой странице — переводим вкладку туда и фокусируем.
      for (const client of windows) {
        if (new URL(client.url).origin === target.origin && 'navigate' in client) {
          try {
            const moved = await client.navigate(url)
            if (moved) return moved.focus()
          } catch {
            // Неуправляемая вкладка не даёт navigate — откроем новое окно ниже.
          }
        }
      }
      return self.clients.openWindow(url)
    })(),
  )
})

// Браузер сменил подписку (истёк ключ): сохраняем новую, если пользовательница вошла.
self.addEventListener('pushsubscriptionchange', (event) => {
  const next = event.newSubscription
  if (!next) return
  event.waitUntil(
    fetch('/api/push/subscription', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: next.toJSON() }),
    }).catch(() => undefined),
  )
})
