/**
 * Бренд «Мама рядом». Знак — сердце одной линией с мамой и малышом внутри (поле 100×90).
 * Источник правды для пути знака: src/components/shell/mama-ryadom-mark.svg (оттуда же генерируются иконки,
 * scripts/icons.mjs). Держать пути одинаковыми.
 */
export const BRAND_NAME = 'Мама рядом'
export const BRAND_TAGLINE = 'Челябинск и область'
export const BRAND_FULL = `${BRAND_NAME} — ${BRAND_TAGLINE}`

export const BRAND_COLORS = {
  mark: '#D9967A',
  wordmark: '#5A3A2E',
  tagline: '#6E4C3E',
  underline: '#E3B49C',
  background: '#FBEDE3',
} as const

export const MARK_VIEWBOX = '0 0 100 90'
export const MARK_PATHS = [
  'M44 15.5 C 39.5 10.5, 33.5 8, 27.5 8 C 15.5 8, 7 17.5, 7 30 C 7 51, 29 66, 50 82 C 71 66, 93 51, 93 30 C 93 17.5, 84.5 8, 72.5 8 C 63.5 8, 56 13.5, 50 21',
  'M71 62 C 73.5 53, 73 45, 69 39.5 C 65 34, 57.5 33.5, 54 38.5 C 51.5 42, 52.5 46, 50.5 49',
  'M69 39.5 C 70 46, 66 51.5, 61 54',
  'M47 47.5 C 40 44.5, 32.5 49, 32 56.5 C 31.5 63.5, 38 68, 45 66.5 C 50 65.5, 53 61, 52.5 56',
  'M40 55.5 C 41.5 53.5, 44.5 54.5, 44 57 C 43.5 59, 41 59, 40.5 57.5',
  'M33 66 C 42 73.5, 57 72.5, 66 62.5',
] as const
