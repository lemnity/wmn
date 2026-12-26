import { Stethoscope } from 'lucide-react'
import Link from 'next/link'

/**
 * Подвал всех экранов: документы, сноска «не заменяет врача», год и разработчик.
 * Тихий, мелким кеглем — не спорит с контентом. На мобиле стоит над нижней навигацией
 * (отступ даёт <main>), на ПК — в конце колонки контента.
 */
const LINKS = [
  { href: '/dokumenty/politika', label: 'Политика конфиденциальности' },
  { href: '/dokumenty/oferta', label: 'Оферта' },
  { href: '/dokumenty', label: 'Документы' },
  { href: '/soglasiya', label: 'Согласия' },
]

export function SiteFooter() {
  return (
    <footer className="mt-10 flex flex-col gap-3 border-t border-line pt-3 text-caption text-ink-muted lg:mt-16 lg:pt-6">
      <nav aria-label="Документы">
        {/* Мобила: политика во всю строку, остальные три — в ряд. Зона нажатия 44px, но строки
            стоят с шагом 36px (-my-1): подвал не «разъезжается». ПК: всё в одну строку. */}
        <ul className="flex flex-wrap gap-x-5">
          {LINKS.map((l, i) => (
            <li key={l.href} className={i === 0 ? 'basis-full sm:basis-auto' : undefined}>
              <Link
                href={l.href}
                className="-my-1 inline-flex min-h-tap items-center underline-offset-4 transition-colors hover:text-ink hover:underline"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line/60 pt-3">
        <p>© {new Date().getFullYear()} Мама рядом</p>
        <a
          href="https://lemmus.studio"
          target="_blank"
          rel="noopener noreferrer"
          className="-my-3 inline-flex min-h-tap items-center underline-offset-4 transition-colors hover:text-ink hover:underline"
        >
          Разработка Леммус.
        </a>
      </div>
      {/* Индикатор-плашка: мягкая лаванда, не красный (красный — только «Срочно» и флаги). */}
      <p className="inline-flex items-start gap-2 self-start rounded-md bg-accent-soft px-3 py-2 text-accent-ink">
        <Stethoscope aria-hidden="true" className="mt-px size-4 shrink-0" strokeWidth={1.75} />
        <span>Информация справочная и не заменяет консультацию врача.</span>
      </p>
    </footer>
  )
}
