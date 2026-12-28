import { Stethoscope } from 'lucide-react'
import Link from 'next/link'

import { BrandMark } from './Logo'

/**
 * Подвал всех экранов — тихий блок «молоко» в конце колонки контента.
 * Слева: знак и имя сервиса, под ними плашка «не заменяет врача» (лаванда, не красный —
 * красный только для «Срочно» и флагов). Справа (ПК) столбиком / ниже (мобила) в строку: документы.
 * Нижняя строка: год и разработчик. Зоны нажатия ссылок 44px, шаг строк плотнее (-my-1).
 * На мобиле стоит над нижней навигацией (отступ даёт <main>).
 */
const LINKS = [
  { href: '/dokumenty/politika', label: 'Политика конфиденциальности' },
  { href: '/dokumenty/oferta', label: 'Оферта' },
  { href: '/dokumenty', label: 'Документы' },
  { href: '/soglasiya', label: 'Согласия' },
]

const linkClass =
  'inline-flex min-h-tap items-center lg:min-h-8 whitespace-nowrap underline-offset-4 transition-colors duration-200 ease-calm hover:text-ink hover:underline'

export function SiteFooter() {
  return (
    <footer data-shell className="mt-8 flex flex-col gap-5 rounded-xl bg-surface/70 p-5 text-caption text-ink-muted lg:mt-6 lg:gap-6 lg:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="h-8 w-9 shrink-0 text-brand-mark" strokeWidth={2.2} />
            <div className="flex flex-col">
              <span className="font-display text-body font-semibold text-ink">Мама рядом</span>
              <span>Челябинск и область</span>
            </div>
          </div>
          <p className="inline-flex items-start gap-2 self-start rounded-md bg-accent-soft px-3 py-2 text-accent-ink">
            <Stethoscope aria-hidden="true" className="mt-px size-4 shrink-0" strokeWidth={1.75} />
            <span>Информация справочная и не заменяет консультацию врача.</span>
          </p>
        </div>

        <nav aria-label="Документы" className="lg:shrink-0">
          {/* Мобила: политика во всю строку, остальные — в ряд. ПК: столбиком в правой колонке. */}
          <ul className="flex flex-wrap gap-x-5 lg:flex-col">
            {LINKS.map((l, i) => (
              <li key={l.href} className={i === 0 ? 'basis-full lg:basis-auto' : undefined}>
                <Link href={l.href} className={`-my-1 ${linkClass}`}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line pt-4">
        <p>© {new Date().getFullYear()} Мама рядом</p>
        <a
          href="https://lemmus.studio"
          target="_blank"
          rel="noopener noreferrer"
          className={`-my-3 ${linkClass}`}
        >
          Разработка Леммус.
        </a>
      </div>
    </footer>
  )
}
