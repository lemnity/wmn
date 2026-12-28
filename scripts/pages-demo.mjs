#!/usr/bin/env node
/**
 * Статичная демо-копия для GitHub Pages (https://lemnity.github.io/wmn/).
 *
 * Pages отдаёт только файлы, поэтому живое приложение (вход, база, запись, формы) там не работает.
 * Скрипт обходит гостевые страницы запущенной демо-сборки и сохраняет HTML и статику в pages-dist/.
 *
 * Порядок (см. docs/deploy.md, раздел «Демо на GitHub Pages»):
 *   NEXT_BASE_PATH=/wmn NEXT_DIST_DIR=.next-demo NEXT_PUBLIC_STATIC_DEMO=1 pnpm build
 *   NEXT_BASE_PATH=/wmn NEXT_DIST_DIR=.next-demo NEXT_PUBLIC_STATIC_DEMO=1 pnpm next start -p 3100
 *   node scripts/pages-demo.mjs
 *
 * Кабинет, API и админка не попадают (вход — только экран формы): обход идёт без сессии и пропускает их.
 *
 * Вторая копия — «вход как Анна» (https://lemnity.github.io/wmn/anna/): та же сборка с basePath /wmn/anna
 * и NEXT_PUBLIC_DEMO_USER=anna, обход идёт под сессией anna@example.local (пароль — SEED_PASSWORD из .env,
 * в логи не попадает) и захватывает кабинет. Кладётся в pages-dist/anna ПОСЛЕ гостевой копии:
 *   DEMO_BASE=/wmn/anna DEMO_ORIGIN=http://localhost:3101 DEMO_OUT=pages-dist/anna DEMO_USER=anna@example.local \
 *     node scripts/pages-demo.mjs
 * Формы и действия там не работают — только просмотр экранов вошедшей.
 */
import { createHash } from 'node:crypto'
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const ORIGIN = process.env.DEMO_ORIGIN || 'http://localhost:3100'
const BASE = process.env.DEMO_BASE || '/wmn'
/** Email демо-пользователя: обход под его сессией, вместе с кабинетом. Без него — гостевая копия. */
const DEMO_USER = process.env.DEMO_USER || ''
const esc = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const BASE_RE = esc(BASE)
const OUT = path.resolve(process.env.DEMO_OUT || 'pages-dist')

const START = [
  '',
  '/roddoma',
  '/podbor',
  '/sumka',
  '/flagi',
  '/srochno',
  '/podderzhka',
  '/sobytiya',
  '/specialisty',
  '/obyavleniya',
  '/kurs',
  '/soglasiya', '/dokumenty', '/privet',
  '/login',
  ...(DEMO_USER
    ? ['/kabinet', '/kabinet/nedelya', '/kabinet/dnevnik', '/kabinet/zapisi', '/kabinet/roddom', '/kabinet/analizy',
       '/kabinet/analizy/priem', '/kabinet/uvedomleniya', '/kabinet/podpiska', '/kabinet/tihiy-rezhim']
    : []),
].map((p) => BASE + p)

/** Разделы, которых в демо нет: им нужен сервер или сессия. */
// Под демо-пользователем кабинет снимаем, но не формы изменения и удаления (там только действия).
const SKIP = DEMO_USER
  ? new RegExp(`^${BASE_RE}/(api|admin|kit|login|kabinet/(udalit|izmenit|etap))(/|$)|/new$|/novaya$|/dobavit$|/zagruzit$`)
  : new RegExp(`^${BASE_RE}/(api|admin|kabinet|kit)(/|$)|/new$|/moi$`)

/** Cookie сессии демо-пользователя (заполняется входом перед обходом). */
let COOKIE = ''
const get = (url, init = {}) => fetch(url, { ...init, headers: { ...(init.headers || {}), ...(COOKIE ? { cookie: COOKIE } : {}) } })

const pages = new Set()
const assets = new Set()
const queue = [...START]

const decode = (s) => s.replaceAll('&amp;', '&')

/** Путь страницы → файл: /wmn/ → index.html, /wmn/roddoma → roddoma.html (Pages сам подставит .html). */
function pageFile(p) {
  let rel = p.slice(BASE.length).replace(/\/$/, '')
  if (!rel) rel = '/index'
  return path.join(OUT, decodeURIComponent(rel) + '.html')
}

function assetFile(p) {
  return path.join(OUT, decodeURIComponent(p.split('?')[0].slice(BASE.length)))
}

function isAsset(p) {
  return p.startsWith(`${BASE}/_next/`) || /\.[a-z0-9]{2,12}$/i.test(p)
}

async function save(file, data) {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, data)
}

/** Ссылки без basePath (обычные <a href="/…">, <img src="/…">) — дописываем basePath. Ссылки на /wmn… не трогаем. */
function withBase(html) {
  return html.replace(/((?:href|src|action|content|poster)=")\/(?!\/|wmn\/|wmn")/g, `$1${BASE}/`)
}

/** next/image (/_next/image?url=…) на Pages не работает: скачиваем картинку и ставим прямой путь. */
async function inlineImages(html) {
  const found = [...new Set(html.match(new RegExp(`${BASE_RE}/_next/image\\?[^"'\\s,)]+`, 'g')) || [])]
  for (const raw of found) {
    const url = decode(raw)
    let res = await get(ORIGIN + url)
    // Оптимизатор демо-сборки может отказать (400 на локальные файлы с basePath) — берём исходник из ?url=.
    if (!res.ok) {
      const src = new URL(url, ORIGIN).searchParams.get('url')
      if (src?.startsWith('/')) res = await get(ORIGIN + src)
    }
    if (!res.ok) {
      console.log(`  нет картинки ${url} → ${res.status}`)
      continue
    }
    const buf = Buffer.from(await res.arrayBuffer())
    const ext = (res.headers.get('content-type') || 'image/webp').split('/')[1].split(';')[0]
    const name = `${BASE}/_img/${createHash('sha1').update(url).digest('hex').slice(0, 16)}.${ext}`
    await save(assetFile(name), buf)
    html = html.replaceAll(raw, name)
  }
  return html
}

function collect(html) {
  const out = []
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) out.push(decode(m[1]))
  for (const m of html.matchAll(/src[sS]et="([^"]+)"/g))
    for (const part of decode(m[1]).split(',')) out.push(part.trim().split(' ')[0])
  // Чанки и стили, которые рантайм Next подгружает сам, — из встроенных скриптов.
  for (const m of html.matchAll(new RegExp(`${BASE_RE}/_next/static/[^"'\\\\\\s)]+`, 'g'))) out.push(m[0])
  return out
}

function enqueue(link) {
  if (!link.startsWith(`${BASE}/`)) return
  const full = link.split('#')[0]
  const p = full.split('?')[0]
  if (isAsset(p)) {
    // Иконки Next отдаёт только с параметром (?icon.xxx.svg): запрашиваем так, сохраняем без него.
    // _img уже сохранены inlineImages — с сервера их не качаем.
    if (!p.startsWith(`${BASE}/_next/image`) && !p.startsWith(`${BASE}/_img/`)) assets.add(full)
    return
  }
  if (SKIP.test(p) || pages.has(p) || queue.includes(p)) return
  queue.push(p)
}

async function crawlPage(p) {
  pages.add(p)
  const res = await get(ORIGIN + p, { redirect: 'manual' })
  if (res.status !== 200) return console.log(`  пропуск ${p} → ${res.status}`)
  let html = withBase(await res.text())
  html = await inlineImages(html)
  collect(html).forEach(enqueue)
  await save(pageFile(p), html)
  console.log(`  страница ${p}`)
}

async function crawlAsset(p) {
  const res = await get(ORIGIN + p)
  // Иконки из src/app с basePath next start не отдаёт — берём исходник (icon.svg, apple-icon.png).
  const icon = p.match(new RegExp(`^${BASE_RE}/((?:apple-)?icon)-[a-z0-9]+\\.(svg|png)`))
  if (!res.ok && icon) {
    const file = assetFile(p)
    await mkdir(path.dirname(file), { recursive: true })
    return copyFile(path.resolve('src/app/(frontend)', `${icon[1]}.${icon[2]}`), file)
  }
  if (!res.ok) return console.log(`  нет файла ${p} → ${res.status}`)
  const type = res.headers.get('content-type') || ''
  if (type.includes('css')) {
    const css = await res.text()
    for (const m of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
      const u = m[1]
      if (u.startsWith('data:') || u.startsWith('#')) continue
      enqueue(u.startsWith('/') ? u : path.posix.join(path.posix.dirname(p), u))
    }
    await save(assetFile(p), css)
  } else if (p.split('?')[0].endsWith('.webmanifest') || type.includes('manifest')) {
    const json = (await res.text()).replace(/"(start_url|scope|src|id)":\s*"\/(?!wmn\/)/g, `"$1":"${BASE}/`)
    await save(assetFile(p), json)
  } else {
    await save(assetFile(p), Buffer.from(await res.arrayBuffer()))
  }
}

await rm(OUT, { recursive: true, force: true })
await mkdir(OUT, { recursive: true })

if (DEMO_USER) {
  const password = process.env.SEED_PASSWORD
  if (!password) throw new Error('DEMO_USER задан, а SEED_PASSWORD нет (возьмите из .env)')
  const res = await fetch(`${ORIGIN}${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: DEMO_USER, password }),
  })
  const token = (res.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).find((c) => c.startsWith('payload-token='))
  if (!res.ok || !token) throw new Error(`Вход демо-пользователя не удался: ${res.status}`)
  COOKIE = token
  console.log(`Вход: ${DEMO_USER} — ок`)
}

console.log(`Обход ${ORIGIN}${BASE}/ → ${OUT}`)
while (queue.length) await crawlPage(queue.shift())

// Статика: CSS может добавить шрифты, поэтому повторяем до пустой очереди.
const done = new Set()
for (;;) {
  const next = [...assets].filter((a) => !done.has(a))
  if (!next.length) break
  for (const a of next) {
    done.add(a)
    await crawlAsset(a)
  }
}

// 404 — та же страница «не найдено», что у приложения.
const nf = await fetch(`${ORIGIN}${BASE}/__net-takoy-stranicy`)
await save(path.join(OUT, '404.html'), withBase(await nf.text()))
// Без .nojekyll Pages выбросит папку _next (Jekyll пропускает файлы на «_»).
await save(path.join(OUT, '.nojekyll'), '')

console.log(`Готово: ${pages.size} страниц обойдено, ${done.size} файлов статики.`)
