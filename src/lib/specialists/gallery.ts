/**
 * Чистые функции галереи специалистов: случайная выборка для главной, монограмма и тон заглушки.
 * Без React и Payload (rules.md 3.2) — покрыты tests/unit/specialistsGallery.test.ts.
 */

/** Источник случайности [0, 1): в коде — Math.random, в тестах — подставной. */
export type Rng = () => number

/** Перемешивание Фишера–Йетса. Исходный массив не меняется. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)))
    const tmp = out[i] as T
    out[i] = out[j] as T
    out[j] = tmp
  }
  return out
}

/** До `n` случайных элементов без повторов. */
export function pickRandom<T>(items: readonly T[], n: number, rng: Rng = Math.random): T[] {
  if (n <= 0) return []
  return shuffle(items, rng).slice(0, n)
}

/** «Анна Петрова» → «АП», «Мария» → «М», «  » → «·». */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts
    .slice(0, 2)
    .map((p) => p.slice(0, 1).toLocaleUpperCase('ru'))
    .join('')
  return letters || '·'
}

/** Стабильный индекс тона заглушки по id: один и тот же специалист всегда одного цвета. */
export function toneIndex(id: string, count: number): number {
  if (count <= 0) return 0
  let h = 0
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h % count
}
