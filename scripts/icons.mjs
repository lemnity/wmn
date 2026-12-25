// Генерирует иконки PWA из SVG-знака (плейсхолдер логотипа, см. docs/design/art-direction.md).
// Запуск: node scripts/icons.mjs. Результат коммитится: в рантайме sharp для иконок не нужен.
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const iconsDir = path.join(publicDir, 'icons')
const appDir = path.join(root, 'src', 'app', '(frontend)')

// Токены v2 из src/app/(frontend)/styles.css: --color-hero и --color-on-hero.
const HERO = '#7D4DB5'
const ON_HERO = '#FFFFFF'

/**
 * Знак — тот же, что в src/components/shell/Logo.tsx: полупрозрачный белый круг и белая волна
 * на цвете шапки.
 * scale — доля стороны, которую занимает круг. Для maskable знак уменьшен,
 * чтобы уместиться в безопасную зону (круг радиусом 40% стороны).
 */
function markSvg({ size, scale, background }) {
  const r = (size * scale) / 2
  const c = size / 2
  // Волна в координатах исходного знака 28×28: M7 15.5 C10 12, 13 19, 21 13 — переносим в круг.
  const k = (r * 2) / 26
  const p = (x, y) => `${(c + (x - 14) * k).toFixed(2)} ${(c + (y - 14) * k).toFixed(2)}`
  const stroke = (2.25 * k).toFixed(2)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : ''}
  <circle cx="${c}" cy="${c}" r="${r.toFixed(2)}" fill="${ON_HERO}" fill-opacity="0.2"/>
  <path d="M${p(7, 15.5)} C ${p(10, 12)}, ${p(13, 19)}, ${p(21, 13)}" stroke="${ON_HERO}" stroke-width="${stroke}" fill="none" stroke-linecap="round"/>
</svg>`
}

async function png(svg, file) {
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(file)
  console.log('  ', path.relative(root, file))
}

await mkdir(iconsDir, { recursive: true })

// Обычные иконки: фон цвета шапки, знак почти во всю сторону.
for (const size of [192, 512]) {
  await png(
    markSvg({ size, scale: 0.86, background: HERO }),
    path.join(iconsDir, `icon-${size}.png`),
  )
}
// Maskable: фон до краёв (система сама обрезает форму), знак внутри безопасной зоны.
for (const size of [192, 512]) {
  await png(
    markSvg({ size, scale: 0.62, background: HERO }),
    path.join(iconsDir, `maskable-${size}.png`),
  )
}
// iOS: 180×180, без прозрачности (иначе фон станет чёрным).
const apple = markSvg({ size: 180, scale: 0.8, background: HERO })
await png(apple, path.join(publicDir, 'apple-touch-icon.png'))
// Файловая конвенция Next (apple-icon / icon) сама добавляет <link> в <head>.
await png(apple, path.join(appDir, 'apple-icon.png'))
await writeFile(
  path.join(appDir, 'icon.svg'),
  markSvg({ size: 64, scale: 0.9, background: HERO }).replace('<rect ', '<rect rx="14" '),
)
console.log('  ', path.relative(root, path.join(appDir, 'icon.svg')))
