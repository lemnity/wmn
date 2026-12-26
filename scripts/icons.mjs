// Генерирует иконки PWA из знака «Мама рядом» (см. docs/design/art-direction.md, раздел «Логотип»).
// Запуск: node scripts/icons.mjs. Результат коммитится: в рантайме sharp для иконок не нужен.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const iconsDir = path.join(publicDir, 'icons')
const appDir = path.join(root, 'src', 'app', '(frontend)')

// v3 «бежевый основной»: фон иконки — --color-hero (#F3E2D3), как theme_color и шапка.
const BG = '#F3E2D3'
// Знак — углублённая терракота: фирменная #D9967A на бежевом даёт 1.94:1 и пропадает на 48px,
// #A85A3E даёт 3.96:1 (норма для графики — 3:1) и остаётся в той же тёплой гамме логотипа.
// Белый знак на фиолетовом (v2) отвергнут: фиолетовый теперь только акцент, а иконка — «лицо» бренда.
const MARK = '#A85A3E'

/**
 * Знак «Мама рядом» берём из src/components/shell/mama-ryadom-mark.svg (источник правды для путей).
 * Линия для иконок толще, чем в логотипе: на 48–60px тонкий штрих исчезает.
 */
const markSource = await readFile(path.join(root, 'src', 'components', 'shell', 'mama-ryadom-mark.svg'), 'utf8')
const markPaths = [...markSource.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1])
if (markPaths.length === 0) throw new Error('В mama-ryadom-mark.svg не найдено ни одного <path>')

/** scale — доля стороны, которую занимает знак (по ширине 100). Для maskable знак в безопасной зоне (80%). */
function markSvg({ size, scale, background, strokeWidth = 5.2, radius = 0 }) {
  const w = size * scale
  const k = w / 100
  const x = (size - w) / 2
  const y = (size - 90 * k) / 2 + 2 * k // чуть ниже центра: у сердца визуальный вес сверху
  const paths = markPaths.map((d) => `<path d="${d}"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${background ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${background}"/>` : ''}
  <g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)})" fill="none" stroke="${MARK}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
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
    markSvg({ size, scale: 0.72, background: BG }),
    path.join(iconsDir, `icon-${size}.png`),
  )
}
// Maskable: фон до краёв (система сама обрезает форму), знак внутри безопасной зоны.
for (const size of [192, 512]) {
  await png(
    markSvg({ size, scale: 0.56, background: BG }),
    path.join(iconsDir, `maskable-${size}.png`),
  )
}
// iOS: 180×180, без прозрачности (иначе фон станет чёрным).
const apple = markSvg({ size: 180, scale: 0.7, background: BG })
await png(apple, path.join(publicDir, 'apple-touch-icon.png'))
// Файловая конвенция Next (apple-icon / icon) сама добавляет <link> в <head>.
await png(apple, path.join(appDir, 'apple-icon.png'))
await writeFile(
  path.join(appDir, 'icon.svg'),
  markSvg({ size: 64, scale: 0.8, background: BG, strokeWidth: 7, radius: 14 }),
)
console.log('  ', path.relative(root, path.join(appDir, 'icon.svg')))
