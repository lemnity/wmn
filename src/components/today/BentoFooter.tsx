import Link from 'next/link'

/** Подвал под бенто-сеткой главной (home.md 9): тихая ссылка и сноска. */
export function BentoFooter() {
  return (
    <p className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-ink-muted">
      <Link
        href="/soglasiya"
        className="inline-flex min-h-tap items-center underline-offset-4 hover:underline"
      >
        Политика конфиденциальности
      </Link>
      <span className="inline-flex min-h-tap items-center">
        Информация справочная и не заменяет консультацию врача
      </span>
    </p>
  )
}
